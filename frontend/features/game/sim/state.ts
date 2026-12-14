import { emptyDay } from "./model";
import { planDay } from "./planning";
import { RULES } from "./rules";
import type { Preference, Room, SimState } from "./types";

/** The four Standard rooms of the starting hotel (west wing, 1st floor). */
export const ROOM_DEFS: { id: string; number: number; traits: Preference[] }[] = [
  { id: "101", number: 101, traits: ["proche-hall"] },
  { id: "102", number: 102, traits: ["calme"] },
  { id: "103", number: 103, traits: ["proche-hall"] },
  { id: "104", number: 104, traits: ["calme"] },
];

/** Litter spots per room (indices used by `Room.trash`). */
export const TRASH_SPOTS = 2;

export function roomTraits(roomId: string): Preference[] {
  return ROOM_DEFS.find((r) => r.id === roomId)?.traits ?? [];
}

export function cleanRoom(id: string, number: number): Room {
  return {
    id,
    number,
    floor: 1,
    type: "STANDARD",
    status: "VACANT",
    occupantId: null,
    reservedFor: null,
    bed: "made",
    towelsClean: true,
    dirty: { sink: false, toilet: false, shower: false, surfaces: false },
    trash: [],
    broken: null,
  };
}

/** A new game: day 1, 07:00, 1 500 €, 2 stars, four clean rooms, no staff. */
export function createSimState(seed: number = Date.now()): SimState {
  const rooms: Record<string, Room> = {};
  for (const def of ROOM_DEFS) rooms[def.id] = cleanRoom(def.id, def.number);
  const s: SimState = {
    version: 1,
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
    roomOrder: ROOM_DEFS.map((r) => r.id),
    guests: {},
    reservations: {},
    requests: {},
    queue: [],
    schedule: [],
    carrying: null,
    pendingKey: null,
    laundry: { clean: RULES.start.cleanLinen, dirty: 0, washing: null },
    desk: null,
    publicAreas: { wcDirt: 0, lobbyTrash: [] },
    today: emptyDay(1),
    lastSummary: null,
    history: [],
    reviews: [],
    negativeDays: 0,
    tutorial: { requestDone: false },
  };
  planDay(s, 1);
  return s;
}
