import { emptyDay } from "./model";
import { planDay } from "./planning";
import { RULES, START_ROOMS } from "./rules";
import { refreshCandidates } from "./staff";
import type { Preference, Room, RoomType, SimState } from "./types";

/**
 * Every room the hotel can ever have. The four Standard rooms 101–104 exist at
 * the start (west wing); the others are built from the office computer (M3.7):
 * 105 in the works area, 106–109 in the corridor extension, 201–206 on the
 * first floor. Traits drive the guests' preferences.
 */
export const ROOM_DEFS: { id: string; number: number; traits: Preference[] }[] = [
  { id: "101", number: 101, traits: ["proche-hall"] },
  { id: "102", number: 102, traits: ["calme"] },
  { id: "103", number: 103, traits: ["proche-hall"] },
  { id: "104", number: 104, traits: ["calme"] },
  { id: "105", number: 105, traits: ["calme"] },
  { id: "106", number: 106, traits: ["calme"] },
  { id: "107", number: 107, traits: ["calme"] },
  { id: "108", number: 108, traits: ["calme"] },
  { id: "109", number: 109, traits: ["calme"] },
  { id: "201", number: 201, traits: ["proche-hall"] },
  { id: "202", number: 202, traits: ["calme"] },
  { id: "203", number: 203, traits: ["proche-hall"] },
  { id: "204", number: 204, traits: ["calme"] },
  { id: "205", number: 205, traits: ["calme"] },
  { id: "206", number: 206, traits: ["calme"] },
];

/** Litter spots per room (indices used by `Room.trash`). */
export const TRASH_SPOTS = 2;

export function roomTraits(roomId: string): Preference[] {
  return ROOM_DEFS.find((r) => r.id === roomId)?.traits ?? [];
}

export function cleanRoom(id: string, number: number, type: RoomType = "STANDARD"): Room {
  return {
    id,
    number,
    floor: Math.floor(number / 100),
    type,
    status: "VACANT",
    occupantId: null,
    reservedFor: null,
    bed: "made",
    towelsClean: true,
    dirty: { sink: false, toilet: false, shower: false, surfaces: false },
    amenitiesMissing: false,
    trash: [],
    broken: null,
    inspectionPending: false,
    inspectionFailed: false,
    worksUntilDay: null,
  };
}

/** Rooms are always listed in number order (key rack, ledger, panels). */
export function sortRoomOrder(s: SimState): void {
  s.roomOrder.sort((a, b) => (s.rooms[a]?.number ?? 0) - (s.rooms[b]?.number ?? 0));
}

/** A new game: day 1, 07:00, 1 500 €, 2 stars, four clean rooms, no staff. */
export function createSimState(seed: number = Date.now()): SimState {
  const rooms: Record<string, Room> = {};
  for (const id of START_ROOMS) rooms[id] = cleanRoom(id, Number(id));
  const s: SimState = {
    version: 2,
    rng: seed >>> 0,
    seq: 0,
    day: 1,
    minute: RULES.time.dayStart,
    phase: "running",
    money: RULES.start.money,
    score: 0,
    stars: RULES.start.stars,
    reputation: RULES.start.reputation,
    ratingHistory: [RULES.start.stars, RULES.start.stars],
    rooms,
    roomOrder: [...START_ROOMS],
    guests: {},
    reservations: {},
    requests: {},
    queue: [],
    lounge: [],
    schedule: [],
    carrying: null,
    pendingKey: null,
    laundry: { clean: RULES.start.cleanLinen, dirty: 0, washing: null },
    stock: { amenities: RULES.start.amenities },
    washerBroken: false,
    desk: null,
    publicAreas: { wcDirt: 0, lobbyTrash: [] },
    staff: {},
    candidates: [],
    built: [],
    projects: [],
    orders: {},
    objectives: [],
    events: [],
    today: emptyDay(1),
    lastSummary: null,
    history: [],
    reviews: [],
    negativeDays: 0,
    totals: { arrivals: 0, roomsCleaned: 0, mealsServed: 0, hires: 0 },
    tutorial: { requestDone: false },
  };
  planDay(s, 1);
  // Candidates of the first day (Clara first): the staff board is never empty.
  refreshCandidates(s);
  return s;
}

/**
 * Brings a save of an older version up to date (missing fields get their
 * starting value). Returns null when the data cannot be a game state.
 */
export function migrateSimState(value: unknown): SimState | null {
  if (typeof value !== "object" || value === null) return null;
  const s = value as Partial<SimState> & { version?: number };
  const version = (value as { version?: number }).version;
  if (version !== 1 && version !== 2) return null;
  if (typeof s.day !== "number" || typeof s.rooms !== "object" || s.rooms === null) return null;
  const fresh = createSimState(1);
  const migrated = { ...fresh, ...s, version: 2 } as SimState;
  migrated.lounge ??= [];
  migrated.stock ??= { amenities: RULES.start.amenities };
  migrated.washerBroken ??= false;
  migrated.staff ??= {};
  migrated.candidates ??= [];
  migrated.built ??= [];
  migrated.projects ??= [];
  migrated.orders ??= {};
  migrated.objectives ??= [];
  migrated.events ??= [];
  migrated.totals ??= { arrivals: 0, roomsCleaned: 0, mealsServed: 0, hires: 0 };
  migrated.today = { ...emptyDay(migrated.day), ...migrated.today };
  for (const room of Object.values(migrated.rooms)) {
    room.amenitiesMissing ??= false;
    room.inspectionPending ??= false;
    room.inspectionFailed ??= false;
    room.worksUntilDay ??= null;
    room.type ??= "STANDARD";
  }
  for (const guest of Object.values(migrated.guests)) {
    guest.roomType ??= "STANDARD";
    guest.diningDay ??= 0;
    guest.table ??= null;
    guest.loungePatience ??= RULES.patience.lounge;
    guest.servedBy ??= null;
  }
  for (const reservation of Object.values(migrated.reservations)) reservation.roomId ??= null;
  for (const request of Object.values(migrated.requests)) request.handledBy ??= null;
  for (const summary of migrated.history) {
    summary.scoreLines ??= [];
    summary.objectivesDone ??= 0;
    summary.objectivesTotal ??= 0;
  }
  return migrated;
}
