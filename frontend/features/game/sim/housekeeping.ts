import { absNow, addScore, rand, randInt, spend, type Emit } from "./model";
import type { Result } from "./desk";
import { RULES } from "./rules";
import type { CarriedKind, CleanTask, Room, SimState } from "./types";

/**
 * RoomService (local): cleaning and linen. A dirty room is cleaned by real
 * actions in the room (strip the bed, make it with clean linen, change the
 * towels, sink, toilet, shower, dust, pick up the litter). When nothing is
 * left, the room becomes available again.
 */
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

export const TASK_LABEL: Record<string, string> = {
  "strip-bed": "Défaire le lit",
  "make-bed": "Faire le lit (draps propres)",
  towels: "Changer les serviettes",
  sink: "Nettoyer le lavabo",
  toilet: "Nettoyer les toilettes",
  shower: "Nettoyer la douche",
  surfaces: "Dépoussiérer le bureau",
};

export function taskLabel(task: CleanTask): string {
  return task.startsWith("trash-") ? "Ramasser les déchets" : (TASK_LABEL[task] ?? task);
}

/** What is still to do before the room can be let again. */
export function remainingTasks(room: Room): CleanTask[] {
  if (room.status !== "DIRTY" && room.status !== "CLEANING") return [];
  const tasks: CleanTask[] = [];
  if (room.bed === "messy") tasks.push("strip-bed");
  if (room.bed !== "made") tasks.push("make-bed");
  if (!room.towelsClean) tasks.push("towels");
  if (room.dirty.sink) tasks.push("sink");
  if (room.dirty.toilet) tasks.push("toilet");
  if (room.dirty.shower) tasks.push("shower");
  if (room.dirty.surfaces) tasks.push("surfaces");
  for (const i of room.trash) tasks.push(`trash-${i}`);
  return tasks;
}

/** Real seconds the director spends on each task (a progress bar in the world). */
export const TASK_DURATION_MS: Record<string, number> = {
  "strip-bed": 1600,
  "make-bed": 2200,
  towels: 1000,
  sink: 1500,
  toilet: 1800,
  shower: 1800,
  surfaces: 1400,
  trash: 700,
  repair: 2400,
  wc: 2200,
  "lobby-trash": 700,
};

export function taskDuration(task: string): number {
  return TASK_DURATION_MS[task.startsWith("trash-") ? "trash" : task] ?? 1200;
}

/** Can this task be done now? (null = yes, otherwise the reason) */
export function taskBlocker(s: SimState, room: Room, task: CleanTask): string | null {
  if (room.status !== "DIRTY" && room.status !== "CLEANING") {
    return room.status === "OCCUPIED" ? "Un client occupe la chambre." : "La chambre est propre.";
  }
  if (!remainingTasks(room).includes(task)) return "C'est déjà fait.";
  if (task === "make-bed" && room.bed === "messy") return "Défaites d'abord le lit.";
  if (task === "make-bed" || task === "towels") {
    if (s.carrying?.kind !== "linen") return "Il faut un kit de linge propre (lingerie).";
  }
  return null;
}

export function doTask(s: SimState, emit: Emit, roomId: string, task: CleanTask): Result {
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  const blocker = taskBlocker(s, room, task);
  if (blocker) return fail(blocker);
  room.status = "CLEANING";
  switch (task) {
    case "strip-bed":
      room.bed = "stripped";
      s.laundry.dirty += 1;
      break;
    case "make-bed":
    case "towels": {
      if (task === "make-bed") room.bed = "made";
      else room.towelsClean = true;
      const carried = s.carrying;
      if (carried) {
        carried.uses = (carried.uses ?? 1) - 1;
        if (carried.uses <= 0) {
          s.carrying = null;
          emit({ type: "carry", kind: null });
        }
      }
      break;
    }
    case "sink":
    case "toilet":
    case "shower":
    case "surfaces":
      room.dirty[task] = false;
      break;
    default:
      room.trash = room.trash.filter((i) => `trash-${i}` !== task);
  }
  if (remainingTasks(room).length === 0) {
    room.status = "VACANT";
    spend(s, emit, `Produits d'accueil — ch. ${room.number}`, RULES.costs.amenities);
    addScore(s, emit, RULES.score.roomCleaned, `Chambre ${room.number} prête`, { roomId });
    emit({ type: "room-ready", roomId });
  }
  return OK;
}

/** Repairs the broken lamp of a room (works whatever the room's status). */
export function repairRoom(s: SimState, roomId: string): Result {
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  if (!room.broken) return fail("Tout fonctionne ici.");
  room.broken = null;
  return OK;
}

/* ------------------------------------------------------------ linen room */

export type ShelfItem = Exclude<CarriedKind, "key">;

export function takeFromStore(s: SimState, emit: Emit, item: ShelfItem): Result {
  if (s.carrying) return fail("Vous avez déjà les mains prises.");
  if (item === "linen" || item === "towels") {
    if (s.laundry.clean <= 0) return fail("Plus de linge propre : lancez une lessive.");
    s.laundry.clean -= 1;
  }
  s.carrying = item === "linen" ? { kind: "linen", uses: 2 } : { kind: item };
  emit({ type: "carry", kind: item });
  return OK;
}

/** Puts back what the director carries (a key goes back on the rack). */
export function putBack(s: SimState, emit: Emit): Result {
  const carried = s.carrying;
  if (!carried) return fail("Vous n'avez rien en main.");
  if (carried.kind === "linen" && (carried.uses ?? 0) >= 2) s.laundry.clean += 1;
  else if (carried.kind === "towels") s.laundry.clean += 1;
  else if (carried.kind === "linen") s.laundry.dirty += 1;
  s.carrying = null;
  emit({ type: "carry", kind: null });
  return OK;
}

export const WASH_MINUTES = 45;

export function startWash(s: SimState, emit: Emit): Result {
  if (s.laundry.washing) return fail("Une lessive est déjà en cours.");
  if (s.laundry.dirty <= 0) return fail("Pas de linge sale à laver.");
  const count = s.laundry.dirty;
  s.laundry.dirty = 0;
  s.laundry.washing = { count, readyAt: absNow(s) + WASH_MINUTES };
  spend(s, emit, `Lessive (${count} kit${count > 1 ? "s" : ""})`, RULES.costs.linenWash * count);
  return OK;
}

export function updateLaundry(s: SimState, emit: Emit): void {
  const washing = s.laundry.washing;
  if (washing && absNow(s) >= washing.readyAt) {
    s.laundry.clean += washing.count;
    s.laundry.washing = null;
    emit({ type: "notice", text: `Lessive terminée : ${washing.count} kit(s) de linge propre.` });
  }
}

/* ------------------------------------------------------------ public areas */

export const LOBBY_TRASH_SPOTS = 4;

/** Guests passing through dirty the public toilets and drop litter in the hall. */
export function soilPublicAreas(s: SimState, guestsInside: number): void {
  if (guestsInside === 0) return;
  if (rand(s) < 0.012 * guestsInside) {
    s.publicAreas.wcDirt = Math.min(3, s.publicAreas.wcDirt + 1);
  }
  if (rand(s) < 0.006 * guestsInside && s.publicAreas.lobbyTrash.length < LOBBY_TRASH_SPOTS) {
    const free = [...Array(LOBBY_TRASH_SPOTS).keys()].filter(
      (i) => !s.publicAreas.lobbyTrash.includes(i),
    );
    const spot = free[randInt(s, 0, free.length - 1)];
    if (spot !== undefined) s.publicAreas.lobbyTrash.push(spot);
  }
}

export function cleanWc(s: SimState, emit: Emit): Result {
  if (s.publicAreas.wcDirt === 0) return fail("Les toilettes sont propres.");
  s.publicAreas.wcDirt = 0;
  addScore(s, emit, 10, "Toilettes publiques nettoyées");
  return OK;
}

export function pickLobbyTrash(s: SimState, emit: Emit, index: number): Result {
  if (!s.publicAreas.lobbyTrash.includes(index)) return fail("Rien à ramasser ici.");
  s.publicAreas.lobbyTrash = s.publicAreas.lobbyTrash.filter((i) => i !== index);
  addScore(s, emit, 5, "Hall propre");
  return OK;
}
