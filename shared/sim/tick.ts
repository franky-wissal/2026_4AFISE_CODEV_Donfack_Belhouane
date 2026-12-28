import { closeDay } from "./day";
import { callFromLounge, checkOut, guestInRoom, leave } from "./desk";
import { soilPublicAreas, updateLaundry } from "./housekeeping";
import {
  absNow,
  addScore,
  changeSatisfaction,
  isBuilt,
  presentGuests,
  rand,
  randInt,
  setGuestState,
  spend,
  weighted,
  type Emit,
} from "./model";
import { updateObjectives } from "./progression";
import { createRequest, openRequestOf, updateRequests } from "./requests";
import {
  diningMinute,
  dropOrdersOf,
  guestAtTable,
  maybeGoToDinner,
  restaurantOpen,
  updateKitchen,
} from "./restaurant";
import { staffMinute } from "./staff";
import { MINUTES_PER_DAY, RULES } from "./rules";
import type { Guest, RequestKind, SimState } from "./types";

/**
 * The simulation clock: one call = one game minute. Time runs even when the
 * director does nothing — guests arrive, wait, lose patience, ask, leave.
 *
 * Walks are performed by the world (Phaser), which reports arrivals through
 * `guestAtDesk`, `guestInRoom`, `guestLeft`… If no world reports (hidden tab,
 * unit tests), walks complete on their own after `RULES.time.walkTimeout`.
 */

/** The guest reached the reception counter. */
export function guestAtDesk(s: SimState, emit: Emit, guestId: string): void {
  const guest = s.guests[guestId];
  if (!guest) return;
  if (guest.state === "arriving") {
    setGuestState(guest, "queued");
    if (!s.queue.includes(guest.id)) s.queue.push(guest.id);
    emit({ type: "guest-arrived", guestId });
  } else if (guest.state === "to-checkout") {
    setGuestState(guest, "checkout-queued");
    guest.patience = guest.patienceMax;
    guest.bellRung = false;
    if (!s.queue.includes(guest.id)) s.queue.push(guest.id);
  }
}

/** The guest walked out of the hotel (end of stay or outing). */
export function guestLeft(s: SimState, guestId: string): void {
  const guest = s.guests[guestId];
  if (!guest) return;
  if (guest.state === "leaving") {
    guest.state = "gone";
    dropOrdersOf(s, guestId);
  } else if (guest.state === "going-out") setGuestState(guest, "away");
}

function deskMinute(s: SimState, emit: Emit, guest: Guest): void {
  if (s.desk?.guestId === guest.id) return; // being served: patience paused
  const rate = guest.state === "awaiting-key" ? RULES.patience.keyWaitRate : 1;
  const before = guest.patience;
  guest.patience = Math.max(0, guest.patience - rate);
  if (guest.patience < guest.patienceMax / 2 && guest.waited % RULES.satisfaction.deskEvery === 0) {
    changeSatisfaction(guest, -1);
  }
  if (
    !guest.bellRung &&
    guest.waited >= RULES.patience.bellAfter &&
    s.queue[0] === guest.id &&
    guest.state !== "awaiting-key"
  ) {
    guest.bellRung = true;
    emit({ type: "bell", guestId: guest.id });
  }
  if (before > 0 && guest.patience === 0) {
    changeSatisfaction(guest, RULES.satisfaction.patienceOut);
    if (guest.state === "checkout-queued") {
      // Leaves the key on the counter; the bill is settled with a 10 % discount.
      checkOut(s, emit, guest.id, { late: true });
    } else if (!guest.reservationId) {
      s.today.leftUnserved += 1;
      s.today.satisfactionSamples.push(guest.satisfaction);
      addScore(s, emit, RULES.score.guestLeftUnserved, "Client parti sans être servi", {
        guestId: guest.id,
      });
      leave(s, guest);
      emit({ type: "guest-left", guestId: guest.id, reason: "unserved" });
    }
    // Booked guests keep waiting (their satisfaction keeps dropping).
  }
}

/** In the lounge: waits for a room, a little less happy every few minutes. */
function loungeMinute(s: SimState, emit: Emit, guest: Guest): void {
  guest.loungePatience = Math.max(0, guest.loungePatience - 1);
  const every = isBuilt(s, "lounge")
    ? RULES.satisfaction.loungeEveryBuilt
    : RULES.satisfaction.loungeEvery;
  if (guest.waited % every === 0) changeSatisfaction(guest, -1);
  if (guest.loungePatience > 0) return;
  const reservation = guest.reservationId ? s.reservations[guest.reservationId] : undefined;
  if (reservation && reservation.status === "CONFIRMED" && !reservation.walkIn) {
    reservation.status = "CANCELLED";
    spend(s, emit, `Dédommagement — ${guest.name}`, RULES.costs.compensation);
    addScore(s, emit, RULES.score.reservationCancelled, "Réservation non honorée", {
      guestId: guest.id,
    });
  } else {
    addScore(s, emit, RULES.score.guestLeftUnserved, "Client parti sans être servi", {
      guestId: guest.id,
    });
  }
  s.today.leftUnserved += 1;
  s.today.satisfactionSamples.push(guest.satisfaction);
  leave(s, guest);
  emit({ type: "guest-left", guestId: guest.id, reason: "unserved" });
}

function roomMinute(s: SimState, emit: Emit, guest: Guest): void {
  const now = s.minute;
  if (s.day >= guest.departureDay && now >= guest.wakeMinute) {
    setGuestState(guest, "to-checkout");
    return;
  }
  if (
    guest.satisfaction < RULES.satisfaction.leaveEarlyBelow &&
    s.day < guest.departureDay &&
    !guest.leavingEarly
  ) {
    guest.leavingEarly = true;
    guest.departureDay = s.day;
    guest.wakeMinute = now;
    emit({ type: "notice", text: `${guest.name} écourte son séjour, très mécontent(e).` });
    return;
  }
  const t = RULES.time;
  if (
    s.day < guest.departureDay &&
    now >= t.outingFrom &&
    now < t.outingTo &&
    guest.backAt === null &&
    !openRequestOf(s, guest.id) &&
    rand(s) < 1 / 60
  ) {
    guest.backAt = (s.day - 1) * MINUTES_PER_DAY + randInt(s, t.returnFrom, t.returnTo);
    setGuestState(guest, "going-out");
    return;
  }
  if (maybeGoToDinner(s, guest)) return;
  const r = RULES.requests;
  if (now >= r.windowFrom && now < r.windowTo && guest.requestedOnDay !== s.day) {
    const tutorial = s.day === 1 && !s.tutorial.requestDone && now >= 18 * 60 && !anyRequest(s);
    if (tutorial) {
      createRequest(s, emit, guest, "towels");
    } else if (rand(s) < r.perEvening / (r.windowTo - r.windowFrom)) {
      const weights = restaurantOpen(s)
        ? { ...r.weights, meal: RULES.requests.mealWeightWithRestaurant }
        : r.weights;
      createRequest(s, emit, guest, weighted(s, weights) as RequestKind);
    }
  }
}

function anyRequest(s: SimState): boolean {
  return Object.keys(s.requests).length > 0;
}

const WALKS: Partial<Record<Guest["state"], number>> = {
  arriving: RULES.time.walkTimeout,
  "to-room": RULES.time.walkTimeout,
  returning: RULES.time.walkTimeout,
  "to-checkout": RULES.time.walkTimeout,
  leaving: RULES.time.walkTimeout,
  "going-out": RULES.time.walkTimeout,
  "to-restaurant": RULES.time.walkTimeout,
  following: RULES.time.followTimeout,
  "checked-in": 5,
};

/** Walk fallbacks: completes a walk the world did not report in time. */
function walkMinute(s: SimState, emit: Emit, guest: Guest): void {
  const limit = WALKS[guest.state];
  if (limit === undefined || guest.waited < limit) return;
  switch (guest.state) {
    case "arriving":
    case "to-checkout":
      guestAtDesk(s, emit, guest.id);
      break;
    case "checked-in":
      setGuestState(guest, "to-room");
      break;
    case "following":
      // The director never came: the guest finds the way alone (no escort bonus).
      setGuestState(guest, "to-room");
      guestInRoom(s, emit, guest.id);
      break;
    case "to-room":
    case "returning":
      guestInRoom(s, emit, guest.id);
      break;
    case "leaving":
    case "going-out":
      guestLeft(s, guest.id);
      break;
    case "to-restaurant":
      guestAtTable(s, emit, guest.id);
      break;
    default:
  }
}

/** Advances the simulation by one game minute. */
export function stepMinute(s: SimState, emit: Emit): void {
  if (s.phase !== "running") return;
  s.minute += 1;
  const now = absNow(s);

  while (s.schedule.length > 0 && (s.schedule[0]?.at ?? Infinity) <= now) {
    const entry = s.schedule.shift();
    const guest = entry ? s.guests[entry.guestId] : undefined;
    if (guest && guest.state === "expected") {
      setGuestState(guest, "arriving");
      guest.arrivedAt = now;
    }
  }

  for (const guest of Object.values(s.guests)) {
    guest.waited += 1;
    switch (guest.state) {
      case "queued":
      case "awaiting-key":
      case "checkout-queued":
        deskMinute(s, emit, guest);
        break;
      case "in-room":
        roomMinute(s, emit, guest);
        break;
      case "lounge":
        loungeMinute(s, emit, guest);
        break;
      case "dining":
        diningMinute(s, guest);
        break;
      case "away":
        if (guest.backAt !== null && now >= guest.backAt) {
          setGuestState(guest, "returning");
          guest.backAt = null;
        }
        break;
      default:
        walkMinute(s, emit, guest);
    }
  }

  if (s.lounge.length > 0) callFromLounge(s, emit);
  updateRequests(s, emit);
  updateLaundry(s, emit);
  updateKitchen(s, emit);
  staffMinute(s, emit);
  updateObjectives(s, emit);
  soilPublicAreas(s, presentGuests(s).length);

  if (s.minute >= RULES.time.dayEnd) closeDay(s, emit);
}
