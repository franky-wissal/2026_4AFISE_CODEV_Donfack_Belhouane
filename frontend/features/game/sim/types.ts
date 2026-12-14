/**
 * Entities of the local game simulation (option A, decision D-G1).
 *
 * Names follow the shared contract where it exists: room statuses are exactly
 * `RoomStatus` values of `shared/enums.ts` (VACANT = "Disponible", etc.).
 * Pure data, serialisable as JSON (saves, future backend sync).
 */

export type RoomStatus = "VACANT" | "RESERVED" | "OCCUPIED" | "DIRTY" | "CLEANING";

export type RoomType = "STANDARD";

/** Parts of a room that must be done before it is ready again. */
export type CleanTask =
  | "strip-bed"
  | "make-bed"
  | "towels"
  | "sink"
  | "toilet"
  | "shower"
  | "surfaces"
  | `trash-${number}`;

export type BedState = "made" | "messy" | "stripped";

export interface Room {
  id: string;
  number: number;
  floor: number;
  type: RoomType;
  status: RoomStatus;
  /** Guest sleeping here (OCCUPIED). */
  occupantId: string | null;
  /** Reservation the room is held for (RESERVED). */
  reservedFor: string | null;
  bed: BedState;
  towelsClean: boolean;
  dirty: { sink: boolean; toilet: boolean; shower: boolean; surfaces: boolean };
  /** Indices of the room's litter spots that hold rubbish. */
  trash: number[];
  /** A fixture broken by a repair request (cleared by the repair). */
  broken: "lamp" | null;
}

export type GuestProfile = "business" | "couple" | "tourist" | "regular" | "demanding";
export type Preference = "calme" | "proche-hall";

export type GuestState =
  | "expected"
  | "arriving"
  | "queued"
  | "awaiting-key"
  | "checked-in"
  | "lounge"
  | "following"
  | "to-room"
  | "in-room"
  | "going-out"
  | "away"
  | "returning"
  | "to-checkout"
  | "checkout-queued"
  | "leaving"
  | "gone";

export interface Extra {
  label: string;
  amount: number;
}

export interface Guest {
  id: string;
  name: string;
  profile: GuestProfile;
  look: string;
  reservationId: string | null;
  nights: number;
  /** What the guest is ready to pay per night. */
  budget: number;
  preferences: Preference[];
  satisfaction: number;
  state: GuestState;
  roomId: string | null;
  patience: number;
  patienceMax: number;
  arrivedAt: number;
  checkedInAt: number | null;
  departureDay: number;
  /** Minute of the departure day when the guest comes down to check out. */
  wakeMinute: number;
  /** Absolute minute of return when away in town. */
  backAt: number | null;
  extras: Extra[];
  discount: number;
  escorted: boolean;
  bellRung: boolean;
  /** True when the guest cut the stay short because of low satisfaction. */
  leavingEarly: boolean;
  /** Minutes spent waiting in the current queue (desk or check-out). */
  waited: number;
  /** Arrival time on the planned day (minute of the day). */
  arrivalMinute: number;
  /** Request already made tonight (at most one per evening). */
  requestedOnDay: number;
}

export type ReservationStatus = "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";

export interface Reservation {
  id: string;
  guestId: string;
  guestName: string;
  roomType: RoomType;
  arrivalDay: number;
  nights: number;
  status: ReservationStatus;
  /** True for walk-in guests booked at the desk. */
  walkIn: boolean;
}

export type RequestKind = "towels" | "pillow" | "water" | "info" | "repair" | "complaint";
export type RequestStatus = "open" | "accepted" | "done" | "expired";

export interface GuestRequest {
  id: string;
  guestId: string;
  roomId: string;
  kind: RequestKind;
  createdAt: number;
  patience: number;
  patienceMax: number;
  status: RequestStatus;
  /** Kind-specific detail (index of the tourist question). */
  detail: number;
}

export type CarriedKind = "key" | "linen" | "towels" | "pillow" | "water";

export interface Carried {
  kind: CarriedKind;
  roomId?: string;
  /** Remaining uses of a clean linen kit (bed + towels). */
  uses?: number;
}

export interface LedgerLine {
  label: string;
  amount: number;
}

export interface DayStats {
  day: number;
  revenue: LedgerLine[];
  expenses: LedgerLine[];
  arrivals: number;
  departures: number;
  refused: number;
  leftUnserved: number;
  requestsDone: number;
  requestsOnTime: number;
  requestsExpired: number;
  roomsNotReady: number;
  satisfactionSamples: number[];
  scoreGained: number;
}

export interface DaySummary {
  day: number;
  revenue: number;
  expenses: number;
  revenueLines: LedgerLine[];
  expenseLines: LedgerLine[];
  arrivals: number;
  departures: number;
  refused: number;
  leftUnserved: number;
  occupiedTonight: number;
  rooms: number;
  satisfaction: number;
  rating: number;
  starsBefore: number;
  starsAfter: number;
  scoreGained: number;
  moneyAfter: number;
}

export interface Review {
  day: number;
  guestName: string;
  satisfaction: number;
  text: string;
}

export interface ScheduledArrival {
  at: number;
  guestId: string;
}

export type SimPhase = "running" | "summary" | "bankrupt";

/** What the director is doing at the desk with the first guest of the queue. */
export type DeskTask = { guestId: string; kind: "check-in" | "check-out" };

export interface SimState {
  version: 1;
  rng: number;
  seq: number;
  day: number;
  minute: number;
  phase: SimPhase;
  money: number;
  score: number;
  stars: number;
  reputation: number;
  ratingHistory: number[];
  rooms: Record<string, Room>;
  roomOrder: string[];
  guests: Record<string, Guest>;
  reservations: Record<string, Reservation>;
  requests: Record<string, GuestRequest>;
  /** Guests at the reception counter, in order of arrival. */
  queue: string[];
  schedule: ScheduledArrival[];
  carrying: Carried | null;
  /** Check-in waiting for the key to be handed over. */
  pendingKey: { guestId: string; roomId: string } | null;
  laundry: { clean: number; dirty: number; washing: { count: number; readyAt: number } | null };
  /** Guest being served at the desk (their patience is paused meanwhile). */
  desk: DeskTask | null;
  publicAreas: { wcDirt: number; lobbyTrash: number[] };
  today: DayStats;
  lastSummary: DaySummary | null;
  history: DaySummary[];
  reviews: Review[];
  negativeDays: number;
  /** Day-1 tutorial script already applied. */
  tutorial: { requestDone: boolean };
}

/** Something the UI should show or animate (toasts, floating points, sounds). */
export type SimEvent =
  | { type: "guest-arrived"; guestId: string }
  | { type: "bell"; guestId: string }
  | { type: "score"; delta: number; reason: string; guestId?: string; roomId?: string }
  | { type: "money"; delta: number; reason: string }
  | { type: "checked-in"; guestId: string; roomId: string }
  | { type: "escorted"; guestId: string }
  | { type: "checked-out"; guestId: string; roomId: string; total: number }
  | { type: "room-ready"; roomId: string }
  | { type: "request-new"; requestId: string }
  | { type: "request-done"; requestId: string; onTime: boolean }
  | { type: "request-expired"; requestId: string }
  | { type: "guest-left"; guestId: string; reason: "unserved" | "refused" | "declined" | "early" }
  | { type: "notice"; text: string }
  | { type: "carry"; kind: CarriedKind | null }
  | { type: "in-room"; guestId: string }
  | { type: "day-summary"; day: number }
  | { type: "level-up"; level: number }
  | { type: "bankrupt" };
