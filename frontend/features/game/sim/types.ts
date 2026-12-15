/**
 * Entities of the local game simulation (option A, decision D-G1).
 *
 * Names follow the shared contract where it exists: room statuses are exactly
 * `RoomStatus` values of `shared/enums.ts` (VACANT = "Disponible", etc.).
 * Pure data, serialisable as JSON (saves, future backend sync).
 */

export type RoomStatus =
  | "VACANT"
  | "RESERVED"
  | "OCCUPIED"
  | "DIRTY"
  | "CLEANING"
  /** Upgrade works in progress (contract value, design §4.1). */
  | "OUT_OF_ORDER";

export type RoomType = "STANDARD" | "SUPERIOR" | "SUITE";

/** Parts of a room that must be done before it is ready again. */
export type CleanTask =
  | "strip-bed"
  | "make-bed"
  | "towels"
  | "sink"
  | "toilet"
  | "shower"
  | "surfaces"
  | "amenities"
  | `trash-${number}`;

export type BedState = "made" | "messy" | "stripped";

export type Breakdown = "lamp" | "leak";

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
  /** Toiletries still to place (after a departure). */
  amenitiesMissing: boolean;
  /** Indices of the room's litter spots that hold rubbish. */
  trash: number[];
  /** A fixture broken by a repair request or a random event (cleared by the repair). */
  broken: Breakdown | null;
  /** Every cleaning task is done: the room waits for the inspection at the door. */
  inspectionPending: boolean;
  /** An inspection already found forgotten spots (no "perfect" bonus any more). */
  inspectionFailed: boolean;
  /** Day on which upgrade works end (OUT_OF_ORDER until that morning). */
  worksUntilDay: number | null;
}

export type GuestProfile = "business" | "couple" | "tourist" | "regular" | "demanding" | "critic";
export type Preference = "calme" | "proche-hall";

export type GuestState =
  | "expected"
  | "arriving"
  | "queued"
  | "awaiting-key"
  | "checked-in"
  /** Waiting in the lounge for a room being prepared. */
  | "lounge"
  | "following"
  | "to-room"
  | "in-room"
  | "going-out"
  | "away"
  | "returning"
  /** Evening meal at the restaurant (M3.8). */
  | "to-restaurant"
  | "dining"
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
  /** Room type booked (price per night). */
  roomType: RoomType;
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
  /** Absolute minute of return when away in town (or end of the meal). */
  backAt: number | null;
  extras: Extra[];
  discount: number;
  escorted: boolean;
  bellRung: boolean;
  /** True when the guest cut the stay short because of low satisfaction. */
  leavingEarly: boolean;
  /** Minutes spent waiting in the current queue (desk, check-out, lounge). */
  waited: number;
  /** Arrival time on the planned day (minute of the day). */
  arrivalMinute: number;
  /** Request already made tonight (at most one per evening). */
  requestedOnDay: number;
  /** Day of the last restaurant meal (at most one per evening). */
  diningDay: number;
  /** Restaurant table while dining. */
  table: number | null;
  /** Patience left while waiting in the lounge (minutes). */
  loungePatience: number;
  /** Employee who checked the guest in or escorts them (null: the director). */
  servedBy: string | null;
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
  /** Room pre-assigned from the ledger before the arrival (RESERVED). */
  roomId: string | null;
}

export type RequestKind =
  "towels" | "pillow" | "water" | "info" | "repair" | "complaint" | "room-change" | "meal";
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
  /** Employee handling the request (null: nobody or the director). */
  handledBy: string | null;
}

export type CarriedKind = "key" | "linen" | "towels" | "pillow" | "water" | "tray";

export interface Carried {
  kind: CarriedKind;
  roomId?: string;
  /** Remaining uses of a clean linen kit (bed + towels). */
  uses?: number;
  /** Restaurant order carried on the tray. */
  orderId?: string;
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
  roomsCleaned: number;
  mealsServed: number;
  satisfactionSamples: number[];
  scoreGained: number;
  /** Bonus/penalty lines of the day (shown in the summary). */
  scoreLines: LedgerLine[];
}

export interface DaySummary {
  day: number;
  revenue: number;
  expenses: number;
  revenueLines: LedgerLine[];
  expenseLines: LedgerLine[];
  scoreLines: LedgerLine[];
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
  objectivesDone: number;
  objectivesTotal: number;
}

export interface Review {
  day: number;
  guestName: string;
  satisfaction: number;
  text: string;
  /** Written by the incognito critic (random event). */
  critic?: boolean;
}

export interface ScheduledArrival {
  at: number;
  guestId: string;
}

export type SimPhase = "running" | "summary" | "bankrupt";

/** What the director is doing at the desk with the first guest of the queue. */
export type DeskTask = { guestId: string; kind: "check-in" | "check-out" };

/* ------------------------------------------------------------ staff (M3.6) */

export type StaffRole =
  "receptionist" | "housekeeper" | "bellhop" | "waiter" | "cook" | "maintenance";

export type Shift = "morning" | "evening";

/** What an employee is busy with. `until` is an absolute game minute. */
export type StaffTask =
  | { kind: "desk"; guestId: string; until: number }
  | { kind: "clean"; roomId: string; until: number }
  | { kind: "linen"; until: number }
  | { kind: "deliver"; requestId: string; until: number }
  | { kind: "escort"; guestId: string; until: number }
  | { kind: "repair"; roomId: string; until: number }
  | { kind: "wc"; until: number }
  | { kind: "lobby-trash"; index: number; until: number }
  | { kind: "cook"; orderId: string; until: number }
  | { kind: "serve"; orderId: string; until: number };

export interface StaffPriorities {
  /** Receptionist: escorts guests when no bellhop is free. */
  escort: boolean;
  /** Housekeeper: also cleans the public toilets and picks up litter. */
  publicAreas: boolean;
  /** Bellhop / receptionist: delivers the small requests (towels, pillow, water). */
  requests: boolean;
}

export interface Employee {
  id: string;
  name: string;
  role: StaffRole;
  look: string;
  shift: Shift;
  /** 0.8 (slow) … 1.25 (fast): divides task durations. */
  speed: number;
  /** 0 … 1: satisfaction bonus of the guests served. */
  friendliness: number;
  /** Salary per day (cents). */
  salary: number;
  hiredDay: number;
  /** First working day (the day after hiring). */
  startsDay: number;
  /** 0 … 100, drops during the shift (design §7.3, fatigue). */
  energy: number;
  task: StaffTask | null;
  priorities: StaffPriorities;
  /** Tasks done since hiring (shown on the staff board). */
  done: number;
}

export interface Candidate {
  id: string;
  name: string;
  role: StaffRole;
  look: string;
  speed: number;
  friendliness: number;
  salary: number;
  hireFee: number;
  /** Short pinned note shown on the card. */
  pitch: string;
}

/* ------------------------------------------------------------ construction (M3.7) */

export interface Project {
  id: string;
  /** Morning on which the works are finished (works end during the night). */
  readyDay: number;
  /** Room concerned by an upgrade. */
  roomId?: string;
}

/* ------------------------------------------------------------ restaurant (M3.8) */

export type OrderStatus = "ordered" | "cooking" | "ready" | "carried" | "served";

export interface Order {
  id: string;
  guestId: string;
  /** Room service (tray to the room) or a meal at a restaurant table. */
  where: "room" | "table";
  roomId: string | null;
  table: number | null;
  dish: string;
  price: number;
  status: OrderStatus;
  createdAt: number;
  /** Cooking ends at this absolute minute (status "cooking"). */
  readyAt: number | null;
  /** Who cooks / carries it (employee id, or "director"). */
  handledBy: string | null;
}

/* ------------------------------------------------------------ progression (M3.9) */

export interface DailyObjective {
  id: string;
  label: string;
  points: number;
  /** Bonus paid in cents when the objective is reached. */
  bonus: number;
  done: boolean;
  failed: boolean;
}

export type RandomEventKind = "critic" | "leak" | "group" | "washer" | "festival";

export interface ActiveEvent {
  kind: RandomEventKind;
  day: number;
  text: string;
}

export interface SimState {
  version: 2;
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
  /** Guests waiting in the lounge for a room, in order. */
  lounge: string[];
  schedule: ScheduledArrival[];
  carrying: Carried | null;
  /** Check-in waiting for the key to be handed over. */
  pendingKey: { guestId: string; roomId: string } | null;
  laundry: { clean: number; dirty: number; washing: { count: number; readyAt: number } | null };
  /** Toiletry sets in stock (one per room prepared). */
  stock: { amenities: number };
  /** The washing machine is out of order (random event) until repaired. */
  washerBroken: boolean;
  /** Guest being served at the desk (their patience is paused meanwhile). */
  desk: DeskTask | null;
  publicAreas: { wcDirt: number; lobbyTrash: number[] };
  staff: Record<string, Employee>;
  candidates: Candidate[];
  /** Built extensions and purchases (catalog ids). */
  built: string[];
  projects: Project[];
  /** Restaurant orders (room service and tables). */
  orders: Record<string, Order>;
  objectives: DailyObjective[];
  events: ActiveEvent[];
  today: DayStats;
  lastSummary: DaySummary | null;
  history: DaySummary[];
  reviews: Review[];
  negativeDays: number;
  /** Lifetime counters used by missions and objectives. */
  totals: { arrivals: number; roomsCleaned: number; mealsServed: number; hires: number };
  /** Day-1 tutorial script already applied. */
  tutorial: { requestDone: boolean };
}

/** Something the UI should show or animate (toasts, floating points, sounds). */
export type SimEvent =
  | { type: "guest-arrived"; guestId: string }
  | { type: "bell"; guestId: string }
  | { type: "score"; delta: number; reason: string; guestId?: string; roomId?: string }
  | { type: "money"; delta: number; reason: string }
  | { type: "checked-in"; guestId: string; roomId: string; by?: string }
  | { type: "escorted"; guestId: string }
  | { type: "checked-out"; guestId: string; roomId: string; total: number; by?: string }
  | { type: "room-ready"; roomId: string; by?: string }
  | { type: "inspection-failed"; roomId: string; missing: string[] }
  | { type: "request-new"; requestId: string }
  | { type: "request-done"; requestId: string; onTime: boolean; by?: string }
  | { type: "request-expired"; requestId: string }
  | { type: "guest-left"; guestId: string; reason: "unserved" | "refused" | "declined" | "early" }
  | { type: "lounge"; guestId: string }
  | { type: "notice"; text: string }
  | { type: "carry"; kind: CarriedKind | null }
  | { type: "in-room"; guestId: string }
  | { type: "day-summary"; day: number }
  | { type: "level-up"; level: number }
  | { type: "hired"; employeeId: string }
  | { type: "staff-arrived"; employeeId: string }
  | { type: "fired"; employeeId: string }
  | { type: "built"; projectId: string }
  | { type: "works-started"; projectId: string }
  | { type: "order-new"; orderId: string }
  | { type: "order-ready"; orderId: string }
  | { type: "order-served"; orderId: string; by?: string }
  | { type: "objective-done"; objectiveId: string }
  | { type: "random-event"; kind: RandomEventKind; text: string }
  | { type: "bankrupt" };
