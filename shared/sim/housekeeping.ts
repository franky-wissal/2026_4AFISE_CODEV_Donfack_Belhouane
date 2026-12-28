import { absNow, addScore, isBuilt, rand, randInt, spend, type Emit } from "./model";
import type { Result } from "./desk";
import { RULES } from "./rules";
import type { CarriedKind, CleanTask, Room, SimState } from "./types";

/**
 * RoomService (local): cleaning, inspection and linen. A dirty room is cleaned
 * by real actions in the room (strip the bed, make it with clean linen, change
 * the towels, sink, toilet, shower, dust, toiletries, litter). When nothing is
 * left, the inspection at the door makes the room available again (design §4.3).
 *
 * `by` names the employee doing the action (null: the director).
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
  amenities: "Déposer les produits d'accueil",
};

export function taskLabel(task: CleanTask): string {
  return task.startsWith("trash-") ? "Ramasser les déchets" : (TASK_LABEL[task] ?? task);
}

/** What is still to do before the room can be inspected. */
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
  if (room.amenitiesMissing) tasks.push("amenities");
  for (const i of room.trash) tasks.push(`trash-${i}`);
  return tasks;
}

/** True while the room is dirty, being cleaned or waiting for its inspection. */
export function needsHousekeeping(room: Room): boolean {
  return room.status === "DIRTY" || room.status === "CLEANING";
}

/** Real milliseconds the director spends on a gesture (a progress bar in the world). */
export function taskDuration(task: string): number {
  const key = task.startsWith("trash-") ? "trash" : task;
  return RULES.housekeeping.taskMs[key] ?? 1200;
}

/** Can this task be done now? (null = yes, otherwise the reason) */
export function taskBlocker(
  s: SimState,
  room: Room,
  task: CleanTask,
  by: string | null = null,
): string | null {
  if (!needsHousekeeping(room)) {
    return room.status === "OCCUPIED" ? "Un client occupe la chambre." : "La chambre est propre.";
  }
  if (!remainingTasks(room).includes(task)) return "C'est déjà fait.";
  if (task === "make-bed" && room.bed === "messy") return "Défaites d'abord le lit.";
  if (task === "amenities" && s.stock.amenities <= 0) {
    return "Plus de produits d'accueil : commandez-en au terminal du bureau.";
  }
  if ((task === "make-bed" || task === "towels") && !by) {
    if (s.carrying?.kind !== "linen") return "Il faut un kit de linge propre (lingerie).";
  }
  if (task === "make-bed" && by && s.laundry.clean <= 0) return "Plus de linge propre.";
  return null;
}

/**
 * Linen: the director carries a kit (uses counted down); an employee takes one
 * clean kit from the shelf to make the bed, the towels being part of that kit.
 */
function consumeLinen(s: SimState, emit: Emit, task: CleanTask, by: string | null): void {
  if (by) {
    if (task === "make-bed") s.laundry.clean -= 1;
    return;
  }
  const carried = s.carrying;
  if (!carried) return;
  carried.uses = (carried.uses ?? 1) - 1;
  if (carried.uses <= 0) {
    s.carrying = null;
    emit({ type: "carry", kind: null });
  }
}

export function doTask(
  s: SimState,
  emit: Emit,
  roomId: string,
  task: CleanTask,
  by: string | null = null,
): Result {
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  const blocker = taskBlocker(s, room, task, by);
  if (blocker) return fail(blocker);
  room.status = "CLEANING";
  switch (task) {
    case "strip-bed":
      room.bed = "stripped";
      s.laundry.dirty += 1;
      break;
    case "make-bed":
    case "towels":
      if (task === "make-bed") room.bed = "made";
      else room.towelsClean = true;
      consumeLinen(s, emit, task, by);
      break;
    case "sink":
    case "toilet":
    case "shower":
    case "surfaces":
      room.dirty[task] = false;
      break;
    case "amenities":
      room.amenitiesMissing = false;
      s.stock.amenities -= 1;
      break;
    default:
      room.trash = room.trash.filter((i) => `trash-${i}` !== task);
  }
  if (remainingTasks(room).length === 0) {
    room.inspectionPending = true;
    if (!by) emit({ type: "notice", text: `Chambre ${room.number} : inspectez-la à la porte.` });
  }
  return OK;
}

/**
 * Inspection at the door (design §4.3): with nothing forgotten the room becomes
 * available; otherwise the list of forgotten spots is shown and the "perfect
 * inspection" bonus is lost.
 */
export function inspectRoom(
  s: SimState,
  emit: Emit,
  roomId: string,
  by: string | null = null,
): Result {
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  if (!needsHousekeeping(room)) return fail("Cette chambre n'est pas à inspecter.");
  const missing = remainingTasks(room);
  if (missing.length > 0) {
    room.inspectionFailed = true;
    const labels = [...new Set(missing.map(taskLabel))];
    emit({ type: "inspection-failed", roomId, missing: labels });
    return fail(`Inspection ratée — oublis : ${labels.join(", ").toLowerCase()}.`);
  }
  const perfect = !room.inspectionFailed;
  room.status = "VACANT";
  room.inspectionPending = false;
  room.inspectionFailed = false;
  s.today.roomsCleaned += 1;
  s.totals.roomsCleaned += 1;
  addScore(s, emit, RULES.score.roomCleaned, `Chambre ${room.number} prête`, { roomId, by });
  if (perfect) {
    addScore(s, emit, RULES.score.inspectionPerfect, "Inspection parfaite", { roomId, by });
  }
  emit({ type: "room-ready", roomId, by: by ?? undefined });
  return OK;
}

/** Repairs the broken lamp or the leaking sink of a room (whatever its status). */
export function repairRoom(s: SimState, roomId: string): Result {
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  if (!room.broken) return fail("Tout fonctionne ici.");
  room.broken = null;
  return OK;
}

/** Marks a room dirty after a departure (or a room change). */
export function markRoomDirty(s: SimState, room: Room): void {
  room.status = "DIRTY";
  room.occupantId = null;
  room.reservedFor = null;
  room.bed = "messy";
  room.towelsClean = false;
  room.dirty = { sink: true, toilet: true, shower: true, surfaces: true };
  room.amenitiesMissing = true;
  room.inspectionPending = false;
  room.inspectionFailed = false;
  room.trash = [0];
  if (rand(s) < RULES.housekeeping.extraTrashChance) room.trash.push(1);
}

/* ------------------------------------------------------------ linen room */

export type ShelfItem = Exclude<CarriedKind, "key" | "tray">;

/** Uses of a fresh linen kit (the cart makes one kit last for three rooms). */
export function linenUses(s: SimState): number {
  return isBuilt(s, "cart") ? RULES.housekeeping.linenUsesWithCart : RULES.housekeeping.linenUses;
}

export function takeFromStore(s: SimState, emit: Emit, item: ShelfItem): Result {
  if (s.carrying) return fail("Vous avez déjà les mains prises.");
  if (item === "linen" || item === "towels") {
    if (s.laundry.clean <= 0) return fail("Plus de linge propre : lancez une lessive.");
    s.laundry.clean -= 1;
  }
  s.carrying = item === "linen" ? { kind: "linen", uses: linenUses(s) } : { kind: item };
  emit({ type: "carry", kind: item });
  return OK;
}

/** Puts back what the director carries (a key goes back on the rack). */
export function putBack(s: SimState, emit: Emit): Result {
  const carried = s.carrying;
  if (!carried) return fail("Vous n'avez rien en main.");
  if (carried.kind === "tray") return fail("Servez d'abord ce plateau.");
  if (carried.kind === "linen" && (carried.uses ?? 0) >= linenUses(s)) s.laundry.clean += 1;
  else if (carried.kind === "towels") s.laundry.clean += 1;
  else if (carried.kind === "linen") s.laundry.dirty += 1;
  s.carrying = null;
  emit({ type: "carry", kind: null });
  return OK;
}

export function washMinutes(s: SimState): number {
  return isBuilt(s, "laundry")
    ? RULES.housekeeping.washMinutesEquipped
    : RULES.housekeeping.washMinutes;
}

export function washCost(s: SimState): number {
  return isBuilt(s, "laundry") ? RULES.costs.linenWashEquipped : RULES.costs.linenWash;
}

export function startWash(s: SimState, emit: Emit): Result {
  if (s.washerBroken) return fail("Le lave-linge est en panne : réparez-le d'abord.");
  if (s.laundry.washing) return fail("Une lessive est déjà en cours.");
  if (s.laundry.dirty <= 0) return fail("Pas de linge sale à laver.");
  const count = s.laundry.dirty;
  s.laundry.dirty = 0;
  s.laundry.washing = { count, readyAt: absNow(s) + washMinutes(s) };
  spend(s, emit, `Lessive (${count} kit${count > 1 ? "s" : ""})`, washCost(s) * count);
  return OK;
}

export function repairWasher(s: SimState, emit: Emit): Result {
  if (!s.washerBroken) return fail("Le lave-linge fonctionne.");
  s.washerBroken = false;
  emit({ type: "notice", text: "Lave-linge réparé." });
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

export const LOBBY_TRASH_SPOTS = RULES.housekeeping.lobbyTrashSpots;

/** Guests passing through dirty the public toilets and drop litter in the hall. */
export function soilPublicAreas(s: SimState, guestsInside: number): void {
  if (guestsInside === 0) return;
  const h = RULES.housekeeping;
  if (rand(s) < h.wcSoilPerGuest * guestsInside) {
    s.publicAreas.wcDirt = Math.min(h.wcMaxDirt, s.publicAreas.wcDirt + 1);
  }
  if (
    rand(s) < h.lobbySoilPerGuest * guestsInside &&
    s.publicAreas.lobbyTrash.length < h.lobbyTrashSpots
  ) {
    const free = [...Array(h.lobbyTrashSpots).keys()].filter(
      (i) => !s.publicAreas.lobbyTrash.includes(i),
    );
    const spot = free[randInt(s, 0, free.length - 1)];
    if (spot !== undefined) s.publicAreas.lobbyTrash.push(spot);
  }
}

export function cleanWc(s: SimState, emit: Emit, by: string | null = null): Result {
  if (s.publicAreas.wcDirt === 0) return fail("Les toilettes sont propres.");
  s.publicAreas.wcDirt = 0;
  addScore(s, emit, RULES.score.wcCleaned, "Toilettes publiques nettoyées", { by });
  return OK;
}

export function pickLobbyTrash(
  s: SimState,
  emit: Emit,
  index: number,
  by: string | null = null,
): Result {
  if (!s.publicAreas.lobbyTrash.includes(index)) return fail("Rien à ramasser ici.");
  s.publicAreas.lobbyTrash = s.publicAreas.lobbyTrash.filter((i) => i !== index);
  addScore(s, emit, RULES.score.lobbyTrash, "Hall propre", { by });
  return OK;
}
