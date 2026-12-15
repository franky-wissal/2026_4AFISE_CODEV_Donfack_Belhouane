import { FIRST_NAMES, GUEST_LOOKS, LAST_NAMES } from "./content";
import { absAt, nextId, pick, rand, randInt } from "./model";
import { ROOM_PRICE, RULES } from "./rules";
import type { Guest, GuestProfile, Preference, RoomType, SimState } from "./types";

/**
 * ReservationService (local): decides who comes today. Bookings are created in
 * the morning and appear in the ledger; walk-ins are only known when they push
 * the door. Demand grows with the stars and is capped by the free rooms.
 */

/**
 * Nights per profile. Shortened on 2026-12-13 (≈ −50 % of played stay time,
 * see PROGRESS.md balancing log): most guests stay one night, couples one or two.
 */
const NIGHTS: Record<GuestProfile, [number, number]> = {
  business: [1, 1],
  couple: [1, 2],
  tourist: [1, 1],
  regular: [1, 1],
  demanding: [1, 1],
  critic: [1, 1],
};

function preferencesFor(s: SimState, profile: GuestProfile): Preference[] {
  if (profile === "couple" || profile === "demanding" || profile === "critic")
    return rand(s) < 0.5 ? ["calme"] : [];
  if (profile === "business") return rand(s) < 0.5 ? ["proche-hall"] : [];
  return [];
}

export function createGuest(
  s: SimState,
  opts: {
    day: number;
    arrivalMinute: number;
    profile: GuestProfile;
    nights?: number;
    booked: boolean;
    roomType?: RoomType;
  },
): Guest {
  const id = nextId(s, "g");
  const [minN, maxN] = NIGHTS[opts.profile];
  const nights = Math.min(RULES.demand.maxNights, opts.nights ?? randInt(s, minN, maxN));
  const roomType = opts.roomType ?? "STANDARD";
  const price = ROOM_PRICE(roomType);
  const patience = RULES.patience.desk[opts.profile] ?? 50;
  const guest: Guest = {
    id,
    name: `${pick(s, FIRST_NAMES)} ${pick(s, LAST_NAMES)}`,
    profile: opts.profile,
    look: pick(s, GUEST_LOOKS),
    reservationId: null,
    nights,
    budget: Math.round(price * (1 + rand(s) * 0.6)),
    preferences: preferencesFor(s, opts.profile),
    satisfaction: RULES.satisfaction.start,
    state: "expected",
    roomId: null,
    patience,
    patienceMax: patience,
    arrivedAt: 0,
    checkedInAt: null,
    departureDay: opts.day + nights,
    wakeMinute: randInt(s, RULES.time.wakeFrom, RULES.time.wakeTo),
    backAt: null,
    extras: [],
    discount: 0,
    escorted: false,
    bellRung: false,
    leavingEarly: false,
    waited: 0,
    arrivalMinute: opts.arrivalMinute,
    requestedOnDay: 0,
    roomType,
    diningDay: 0,
    table: null,
    loungePatience: RULES.patience.lounge,
    servedBy: null,
  };
  s.guests[id] = guest;
  if (opts.booked) {
    const reservationId = nextId(s, "r");
    guest.reservationId = reservationId;
    s.reservations[reservationId] = {
      id: reservationId,
      guestId: id,
      guestName: guest.name,
      roomType,
      arrivalDay: opts.day,
      nights,
      status: "CONFIRMED",
      walkIn: false,
      roomId: null,
    };
  }
  s.schedule.push({ at: absAt(opts.day, opts.arrivalMinute), guestId: id });
  return guest;
}

/** Rooms still taken tonight by guests who stay past this day. */
function roomsTakenTonight(s: SimState, day: number): number {
  return Object.values(s.guests).filter(
    (g) => g.roomId !== null && g.state !== "gone" && g.departureDay > day,
  ).length;
}

/** Rooms that can host guests tonight (built and not under works). */
export function usableRooms(s: SimState): number {
  return s.roomOrder.filter((id) => s.rooms[id]?.status !== "OUT_OF_ORDER").length;
}

/** Room type a booking asks for: better types only when the hotel has them. */
function bookedType(s: SimState): RoomType {
  const types = new Set(Object.values(s.rooms).map((r) => r.type));
  const roll = rand(s);
  if (types.has("SUITE") && roll < RULES.demand.suiteShare) return "SUITE";
  if (types.has("SUPERIOR") && roll < RULES.demand.suiteShare + RULES.demand.superiorShare) {
    return "SUPERIOR";
  }
  return "STANDARD";
}

/** Day of the week (1 = first day of the game; days 6 and 7 are the weekend). */
export function isWeekend(day: number): boolean {
  return RULES.time.weekendDays.includes(day % 7);
}

/** Plans the arrivals of `day` (called at the start of the game and every morning). */
export function planDay(s: SimState, day: number): void {
  const free = usableRooms(s) - roomsTakenTonight(s, day);
  const festival = s.events.some((e) => e.day === day && e.kind === "festival");
  const demand = Math.round(
    RULES.demand.base +
      RULES.demand.perStar * (s.stars - 1) +
      (isWeekend(day) ? RULES.demand.weekendExtra : 0) +
      (festival ? RULES.events.festivalExtra : 0) +
      (rand(s) * 2 - 1),
  );
  // Day 1 stays gentle: the tutorial guest plus two others.
  const count = Math.max(1, Math.min(demand, free + 1, day === 1 ? 2 : Infinity));
  const from = RULES.time.arrivalsFrom;
  const to = RULES.time.arrivalsTo;
  const slot = (to - from) / count;
  let booked = 0;
  const critic = s.events.some((e) => e.day === day && e.kind === "critic");
  for (let i = 0; i < count; i++) {
    const minute = Math.round(from + slot * i + rand(s) * slot * 0.8);
    const wantsBooking = rand(s) < RULES.demand.reservationShare;
    const canBook = booked < free;
    const profile =
      critic && i === Math.floor(count / 2)
        ? "critic"
        : pick<GuestProfile>(s, [
            "business",
            "couple",
            "tourist",
            "tourist",
            "regular",
            "demanding",
          ]);
    const isBooked = wantsBooking && canBook && profile !== "critic";
    if (isBooked) booked += 1;
    createGuest(s, {
      day,
      arrivalMinute: minute,
      profile,
      booked: isBooked,
      roomType: isBooked ? bookedType(s) : "STANDARD",
    });
  }

  const group = s.events.some((e) => e.day === day && e.kind === "group");
  if (group) {
    // A small group of tourists pushes the door together in the afternoon.
    const at = randInt(s, 14 * 60, 16 * 60);
    for (let i = 0; i < RULES.events.groupSize; i++) {
      createGuest(s, { day, arrivalMinute: at + i, profile: "tourist", nights: 1, booked: false });
    }
  }

  if (day === 1) {
    // Tutorial: a booked business traveller for one night walks in right away,
    // so the first check-in happens in the morning and the check-out on day 2.
    createGuest(s, {
      day,
      arrivalMinute: RULES.time.firstArrival,
      profile: "business",
      nights: 1,
      booked: true,
    });
  }
  s.schedule.sort((a, b) => a.at - b.at);
}
