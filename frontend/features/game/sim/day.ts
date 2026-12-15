import { finishProjects } from "./build";
import { leave } from "./desk";
import { needsHousekeeping } from "./housekeeping";
import { clamp, emptyDay, roomList, spend, addScore, type Emit } from "./model";
import { planDay } from "./planning";
import { closeObjectives, drawObjectives, rollEvent, vendingTakings } from "./progression";
import { paySalaries, refreshCandidates, restStaff } from "./staff";
import { RULES } from "./rules";
import type { DaySummary, SimState } from "./types";

/**
 * FinanceService + ScoringService (local): closing the day at 23:00. Charges are
 * paid, the day's rating moves the stars, bankruptcy is checked, the summary
 * is shown. The next morning starts at 07:00 with new arrivals.
 */

const mean = (values: number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

export function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function closeDay(s: SimState, emit: Emit): DaySummary {
  // Guests still waiting at 23:00 give up.
  for (const guest of Object.values(s.guests)) {
    if (guest.state === "queued" || guest.state === "awaiting-key" || guest.state === "lounge") {
      const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
      if (reservation && reservation.status === "CONFIRMED") {
        reservation.status = "CANCELLED";
        if (!reservation.walkIn) {
          spend(s, emit, `Dédommagement — ${guest.name}`, RULES.costs.compensation);
        }
        addScore(s, emit, RULES.score.reservationCancelled, "Réservation non honorée", {
          guestId: guest.id,
        });
      } else {
        addScore(s, emit, RULES.score.guestLeftUnserved, "Client parti sans être servi", {
          guestId: guest.id,
        });
      }
      s.today.leftUnserved += 1;
      leave(s, guest);
      guest.state = "gone";
    }
    if (guest.state === "expected" && guest.reservationId) {
      // A booked guest who never came (should not happen: arrivals end at 19:30).
      guest.state = "gone";
    }
  }
  s.schedule = s.schedule.filter((e) => s.guests[e.guestId]?.state === "expected");

  const rooms = roomList(s);
  const inHouseCount = Object.values(s.guests).filter((g) => g.roomId && g.state !== "gone").length;
  vendingTakings(s, emit, inHouseCount);
  paySalaries(s, emit);
  closeObjectives(s, emit);
  spend(
    s,
    emit,
    `Charges (${rooms.length} chambres : énergie, eau, taxes)`,
    RULES.costs.chargePerRoomPerDay * rooms.length,
  );

  const inHouse = Object.values(s.guests).filter((g) => g.roomId && g.state !== "gone");
  const satisfaction =
    mean([...s.today.satisfactionSamples, ...inHouse.map((g) => g.satisfaction)]) ??
    s.lastSummary?.satisfaction ??
    RULES.satisfaction.start;
  const roomsLeftDirty = rooms.filter((r) => needsHousekeeping(r)).length;
  const c = RULES.rating.cleanliness;
  const cleanliness = clamp(
    100 -
      c.perDirtyRoom * roomsLeftDirty -
      c.perWcDirt * s.publicAreas.wcDirt -
      c.perLobbyTrash * s.publicAreas.lobbyTrash.length,
    0,
    100,
  );
  const sv = RULES.rating.service;
  const service = clamp(
    100 -
      sv.perUnserved * s.today.leftUnserved -
      sv.perExpired * s.today.requestsExpired -
      sv.perRefused * s.today.refused,
    0,
    100,
  );
  const w = RULES.rating.weights;
  const rating =
    (w.satisfaction * satisfaction + w.cleanliness * cleanliness + w.service * service) / 20;

  s.ratingHistory = [...s.ratingHistory, rating].slice(-RULES.rating.window);
  const target = roundHalf(mean(s.ratingHistory) ?? rating);
  const starsBefore = s.stars;
  const step = RULES.rating.maxDailyChange;
  s.stars = clamp(clamp(target, starsBefore - step, starsBefore + step), 0.5, 5);
  s.reputation = Math.round(clamp((mean(s.ratingHistory) ?? rating) * 20, 0, 100));

  const revenue = s.today.revenue.reduce((sum, l) => sum + l.amount, 0);
  const expenses = s.today.expenses.reduce((sum, l) => sum + l.amount, 0);
  s.negativeDays = s.money < 0 ? s.negativeDays + 1 : 0;

  const summary: DaySummary = {
    day: s.day,
    revenue,
    expenses,
    revenueLines: s.today.revenue,
    expenseLines: s.today.expenses,
    arrivals: s.today.arrivals,
    departures: s.today.departures,
    refused: s.today.refused,
    leftUnserved: s.today.leftUnserved,
    occupiedTonight: rooms.filter((r) => r.status === "OCCUPIED").length,
    rooms: rooms.length,
    satisfaction: Math.round(satisfaction),
    rating: Math.round(rating * 10) / 10,
    starsBefore,
    starsAfter: s.stars,
    scoreGained: s.today.scoreGained,
    moneyAfter: s.money,
    scoreLines: s.today.scoreLines,
    objectivesDone: s.objectives.filter((o) => o.done).length,
    objectivesTotal: s.objectives.length,
  };
  s.lastSummary = summary;
  s.history = [...s.history, summary].slice(-30);
  s.desk = null;

  if (s.negativeDays >= RULES.bankruptcy.negativeDays) {
    s.phase = "bankrupt";
    emit({ type: "bankrupt" });
  } else {
    s.phase = "summary";
  }
  emit({ type: "day-summary", day: s.day });
  return summary;
}

/** After the summary: night passes, a new day starts at 07:00. */
export function startNextDay(s: SimState, emit: Emit = () => undefined): void {
  if (s.phase !== "summary") return;
  s.day += 1;
  s.minute = RULES.time.dayStart;
  s.today = emptyDay(s.day);
  s.phase = "running";
  // Forget what is over: guests gone, requests closed.
  for (const [id, guest] of Object.entries(s.guests)) {
    if (guest.state === "gone") delete s.guests[id];
  }
  for (const [id, request] of Object.entries(s.requests)) {
    if (request.status === "done" || !s.guests[request.guestId]) delete s.requests[id];
    else if (request.status === "expired") request.status = "done";
  }
  for (const [id, reservation] of Object.entries(s.reservations)) {
    if (reservation.status !== "CONFIRMED" && reservation.status !== "CHECKED_IN") {
      if (reservation.arrivalDay < s.day - 3) delete s.reservations[id];
    }
  }
  finishProjects(s, emit);
  restStaff(s);
  rollEvent(s, emit);
  planDay(s, s.day);
  drawObjectives(s);
  refreshCandidates(s);
}
