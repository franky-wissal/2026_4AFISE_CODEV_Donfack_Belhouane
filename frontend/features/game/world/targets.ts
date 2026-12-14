import { INTERACTIONS } from "@/features/game/content/interactables";
import type { InteractableId } from "@/features/game/content/ids";
import { PROFILE_LABEL } from "@/features/game/sim/content";
import { deskGuest } from "@/features/game/sim/desk";
import { needsHousekeeping, remainingTasks, taskLabel } from "@/features/game/sim/housekeeping";
import { isBuilt } from "@/features/game/sim/model";
import { openRequestOf } from "@/features/game/sim/requests";
import { ordersReady, ordersToCook } from "@/features/game/sim/restaurant";
import type { CleanTask, SimState } from "@/features/game/sim/types";
import type { Point } from "@/phaser/world/grid";
import {
  DESK_SERVE,
  interactables,
  KEY_RACK,
  KEY_RACK_POINT,
  LOBBY_TRASH_POINTS,
} from "@/phaser/world/hotelMap";
import { FLOOR1_LANDING, KITCHEN, RESTAURANT_ENTRY } from "@/phaser/world/extensions";
import { ROOM_LAYOUTS, WC_MARKER, WING_POINTS, type FixtureId } from "@/phaser/world/westWing";

/**
 * What the director can use around her. Pure functions shared by the scene
 * (which object is in reach, where to draw the E prompt) and the store (what
 * pressing E does). A target is identified by a string key:
 *
 *   static:<id> · desk · key-rack · guest:<id> · fixture:<room>:<fixture>
 *   linen-shelf · washer · fridge · wc · lobby-trash:<n> · door:<room>
 *   stove · pass · exit:<restaurant|elevator>
 */
export type Target =
  | { kind: "static"; id: InteractableId }
  | { kind: "desk" }
  | { kind: "key-rack" }
  | { kind: "guest"; guestId: string }
  | { kind: "fixture"; roomId: string; fixture: FixtureId }
  | { kind: "linen-shelf" }
  | { kind: "washer" }
  | { kind: "fridge" }
  | { kind: "wc" }
  | { kind: "lobby-trash"; index: number }
  /** Room door: inspection once the cleaning is done. */
  | { kind: "door"; roomId: string }
  /** Kitchen (M3.8): the stove, the pass where dishes wait. */
  | { kind: "stove" }
  | { kind: "pass" }
  /** Way back to the lobby from the restaurant or the first floor. */
  | { kind: "exit"; portal: "restaurant" | "elevator" };

export function targetKey(t: Target): string {
  switch (t.kind) {
    case "static":
      return `static:${t.id}`;
    case "guest":
      return `guest:${t.guestId}`;
    case "fixture":
      return `fixture:${t.roomId}:${t.fixture}`;
    case "lobby-trash":
      return `lobby-trash:${t.index}`;
    case "door":
      return `door:${t.roomId}`;
    case "exit":
      return `exit:${t.portal}`;
    default:
      return t.kind;
  }
}

export function parseTarget(key: string): Target | null {
  const [kind, a, b] = key.split(":");
  switch (kind) {
    case "static":
      return a && a in INTERACTIONS ? { kind: "static", id: a as InteractableId } : null;
    case "guest":
      return a ? { kind: "guest", guestId: a } : null;
    case "fixture":
      return a && b ? { kind: "fixture", roomId: a, fixture: b as FixtureId } : null;
    case "lobby-trash":
      return { kind: "lobby-trash", index: Number(a) };
    case "door":
      return a ? { kind: "door", roomId: a } : null;
    case "exit":
      return a === "restaurant" || a === "elevator" ? { kind: "exit", portal: a } : null;
    case "stove":
    case "pass":
      return { kind };
    case "desk":
    case "key-rack":
    case "linen-shelf":
    case "washer":
    case "fridge":
    case "wc":
      return { kind };
    default:
      return null;
  }
}

/** Cleaning task done at a fixture, given the room's current state. */
export function fixtureTask(sim: SimState, roomId: string, fixture: FixtureId): CleanTask | null {
  const room = sim.rooms[roomId];
  if (!room) return null;
  const tasks = remainingTasks(room);
  // The sink is cleaned first, then the toiletries are set on its shelf.
  const sink: CleanTask = room.dirty.sink ? "sink" : "amenities";
  const wanted: CleanTask | null =
    fixture === "bed"
      ? room.bed === "messy"
        ? "strip-bed"
        : "make-bed"
      : fixture === "desk"
        ? "surfaces"
        : fixture === "lamp"
          ? null
          : fixture === "sink"
            ? sink
            : fixture;
  return wanted && tasks.includes(wanted) ? wanted : null;
}

/** A broken equipment repaired at this fixture (lamp at the nightstand, leak at the sink). */
export function fixtureRepair(sim: SimState, roomId: string, fixture: FixtureId): boolean {
  const broken = sim.rooms[roomId]?.broken;
  return (fixture === "lamp" && broken === "lamp") || (fixture === "sink" && broken === "leak");
}

export interface Candidate {
  target: Target;
  point: Point;
  radius: number;
  /** Where the E prompt is drawn (top of the object). */
  anchor: Point;
}

const STATIC_ANCHORS: Partial<Record<InteractableId, Point>> = {};

/** Every usable target right now (positions of the guests come from the world). */
export function candidates(sim: SimState, guests: Map<string, Point>): Candidate[] {
  const list: Candidate[] = [];
  for (const spot of interactables) {
    if (spot.id === "receptionist") continue; // Clara is hired later (M3.6)
    for (const point of spot.points) {
      list.push({
        target: { kind: "static", id: spot.id },
        point,
        radius: spot.radius,
        anchor: STATIC_ANCHORS[spot.id] ?? { x: point.x, y: point.y - 30 },
      });
    }
  }
  if (sim.queue.length > 0) {
    list.push({
      target: { kind: "desk" },
      point: DESK_SERVE,
      radius: 20,
      anchor: { x: DESK_SERVE.x - 16, y: DESK_SERVE.y + 20 }, // on the counter, beside the guest
    });
  }
  list.push({
    target: { kind: "key-rack" },
    point: KEY_RACK_POINT,
    radius: 16,
    anchor: { x: KEY_RACK.x, y: KEY_RACK.y - 18 },
  });
  for (const [guestId, pos] of guests) {
    const guest = sim.guests[guestId];
    if (!guest) continue;
    if (
      !["in-room", "following", "checked-in", "to-room", "dining", "lounge"].includes(guest.state)
    )
      continue;
    list.push({
      target: { kind: "guest", guestId },
      point: pos,
      radius: 22,
      anchor: { x: pos.x, y: pos.y - 36 },
    });
  }
  for (const room of ROOM_LAYOUTS) {
    const state = sim.rooms[room.roomId];
    if (!state) continue;
    for (const [fixture, def] of Object.entries(room.fixtures) as [
      FixtureId,
      (typeof room.fixtures)[FixtureId],
    ][]) {
      const usable =
        fixtureRepair(sim, room.roomId, fixture) || fixtureTask(sim, room.roomId, fixture) !== null;
      if (!usable) continue;
      list.push({
        target: { kind: "fixture", roomId: room.roomId, fixture },
        point: def.point,
        radius: 16,
        anchor: { x: def.marker.x, y: def.marker.y - 16 },
      });
    }
    if (state.status === "CLEANING") {
      list.push({
        target: { kind: "door", roomId: room.roomId },
        point: room.door,
        radius: 14,
        anchor: { x: room.door.x, y: room.door.y - 26 },
      });
    }
  }
  list.push(
    {
      target: { kind: "linen-shelf" },
      point: WING_POINTS.linenShelf,
      radius: 16,
      anchor: { x: WING_POINTS.linenShelf.x, y: 30 },
    },
    {
      target: { kind: "washer" },
      point: WING_POINTS.washer,
      radius: 16,
      anchor: { x: WING_POINTS.washer.x, y: 42 },
    },
    {
      target: { kind: "fridge" },
      point: WING_POINTS.fridge,
      radius: 14,
      anchor: { x: WING_POINTS.fridge.x, y: 106 },
    },
  );
  if (isBuilt(sim, "restaurant")) {
    list.push(
      {
        target: { kind: "stove" },
        point: KITCHEN.stove,
        radius: 18,
        anchor: { x: KITCHEN.stove.x, y: KITCHEN.stove.y - 50 },
      },
      {
        target: { kind: "pass" },
        point: KITCHEN.pass,
        radius: 18,
        anchor: { x: KITCHEN.pass.x, y: KITCHEN.pass.y - 34 },
      },
      {
        target: { kind: "exit", portal: "restaurant" },
        point: RESTAURANT_ENTRY,
        radius: 16,
        anchor: { x: RESTAURANT_ENTRY.x, y: RESTAURANT_ENTRY.y - 30 },
      },
    );
  }
  if (isBuilt(sim, "floor-1")) {
    list.push({
      target: { kind: "exit", portal: "elevator" },
      point: FLOOR1_LANDING,
      radius: 16,
      anchor: { x: FLOOR1_LANDING.x, y: FLOOR1_LANDING.y - 40 },
    });
  }
  if (sim.publicAreas.wcDirt > 0) {
    list.push({
      target: { kind: "wc" },
      point: WING_POINTS.wc,
      radius: 18,
      anchor: { x: WC_MARKER.x, y: WC_MARKER.y - 22 },
    });
  }
  for (const index of sim.publicAreas.lobbyTrash) {
    const p = LOBBY_TRASH_POINTS[index];
    if (p)
      list.push({
        target: { kind: "lobby-trash", index },
        point: p,
        radius: 14,
        anchor: { x: p.x, y: p.y - 14 },
      });
  }
  return list;
}

/** Nearest target in reach of the director's feet. */
export function findTarget(
  feet: Point,
  sim: SimState,
  guests: Map<string, Point>,
): Candidate | null {
  let best: Candidate | null = null;
  let bestDistance = Infinity;
  for (const c of candidates(sim, guests)) {
    const d = Math.hypot(c.point.x - feet.x, c.point.y - feet.y);
    if (d <= c.radius && d < bestDistance) {
      best = c;
      bestDistance = d;
    }
  }
  return best;
}

const FIXTURE_NAME: Record<FixtureId, string> = {
  bed: "le lit",
  towels: "les serviettes",
  sink: "le lavabo",
  toilet: "les toilettes",
  shower: "la douche",
  desk: "le bureau",
  lamp: "la lampe",
  "trash-0": "les déchets",
  "trash-1": "les déchets",
};

/** "E — <text>" shown at the bottom of the screen. */
export function promptText(key: string, sim: SimState): string {
  const t = parseTarget(key);
  if (!t) return "";
  switch (t.kind) {
    case "static": {
      const i = INTERACTIONS[t.id];
      return `${i.verb} ${i.name}`;
    }
    case "desk": {
      const guest = deskGuest(sim);
      if (!guest) return "Réception";
      if (guest.state === "checkout-queued") return `Encaisser le départ de ${guest.name}`;
      if (guest.state === "awaiting-key") {
        return sim.carrying?.kind === "key"
          ? `Remettre la clé à ${guest.name}`
          : `${guest.name} attend sa clé (tableau des clés)`;
      }
      return `Accueillir ${guest.name}`;
    }
    case "key-rack": {
      if (sim.carrying?.kind === "key") return "Raccrocher la clé";
      const pending = sim.pendingKey;
      return pending ? `Prendre la clé de la chambre ${pending.roomId}` : "Tableau des clés";
    }
    case "guest": {
      const guest = sim.guests[t.guestId];
      if (!guest) return "";
      const tray =
        sim.carrying?.kind === "tray" ? sim.orders[sim.carrying.orderId ?? ""] : undefined;
      if (tray && tray.guestId === guest.id) return `Servir : ${tray.dish}`;
      if (guest.state === "lounge") return `Rassurer ${guest.name} (salon)`;
      const request =
        openRequestOf(sim, guest.id) ??
        Object.values(sim.requests).find((r) => r.guestId === guest.id && r.status === "expired");
      return request
        ? `Écouter ${guest.name}`
        : `Parler à ${guest.name} (${PROFILE_LABEL[guest.profile].toLowerCase()})`;
    }
    case "fixture": {
      if (fixtureRepair(sim, t.roomId, t.fixture)) {
        return t.fixture === "lamp" ? "Réparer la lampe de chevet" : "Réparer la fuite du lavabo";
      }
      const task = fixtureTask(sim, t.roomId, t.fixture);
      return task ? taskLabel(task) : FIXTURE_NAME[t.fixture];
    }
    case "linen-shelf":
      return `Étagère à linge (${sim.laundry.clean} kit${sim.laundry.clean > 1 ? "s" : ""} propre${sim.laundry.clean > 1 ? "s" : ""})`;
    case "door": {
      const room = sim.rooms[t.roomId];
      return room && needsHousekeeping(room)
        ? `Inspecter la chambre ${room.number}${room.inspectionPending ? " (ménage terminé)" : ""}`
        : "Porte";
    }
    case "washer":
      if (sim.washerBroken) return "Réparer le lave-linge (en panne)";
      return sim.laundry.washing
        ? "Lessive en cours…"
        : `Lancer une lessive (${sim.laundry.dirty} kit${sim.laundry.dirty > 1 ? "s" : ""} sale${sim.laundry.dirty > 1 ? "s" : ""})`;
    case "fridge":
      return "Prendre une bouteille d'eau";
    case "wc":
      return "Nettoyer les toilettes publiques";
    case "lobby-trash":
      return "Ramasser les déchets";
    case "stove": {
      const n = ordersToCook(sim).length;
      return n > 0 ? `Cuisiner (${n} commande${n > 1 ? "s" : ""})` : "Fourneau — aucune commande";
    }
    case "pass": {
      if (sim.carrying?.kind === "tray") return "Plateau en main : servez le client";
      const n = ordersReady(sim).length;
      return n > 0 ? `Prendre un plat prêt (${n})` : "Passe — aucun plat prêt";
    }
    case "exit":
      return "Retourner dans le hall";
  }
}

/* ------------------------------------------------------------ mission marker */

const above = (p: Point, dy = 34): Point => ({ x: p.x, y: p.y - dy });

/**
 * Where the quest marker floats for a mission step completed by a game event
 * (steps tied to an object are placed by the scene on the object itself).
 */
export function missionMarker(event: string | undefined, sim: SimState): Point | null {
  const linen = { x: WING_POINTS.linenShelf.x, y: 34 };
  switch (event) {
    case "checked-in":
    case "checked-out": {
      if (sim.pendingKey && sim.carrying?.kind !== "key")
        return { x: KEY_RACK.x, y: KEY_RACK.y - 20 };
      if (sim.queue.length > 0) return above(DESK_SERVE, 40);
      return null;
    }
    case "in-room": {
      const guest = Object.values(sim.guests).find((g) =>
        ["following", "to-room", "checked-in"].includes(g.state),
      );
      const room = guest?.roomId ? ROOM_LAYOUTS.find((r) => r.roomId === guest.roomId) : undefined;
      return room ? above(room.door, 30) : null;
    }
    case "request-done": {
      const request = Object.values(sim.requests).find((r) => r.status !== "done");
      if (!request) return null;
      const item =
        request.kind === "towels" || request.kind === "pillow" || request.kind === "water";
      if (request.status === "accepted" && item && sim.carrying?.kind !== request.kind) {
        return request.kind === "water" ? above(WING_POINTS.fridge, 30) : linen;
      }
      const room = ROOM_LAYOUTS.find((r) => r.roomId === request.roomId);
      return room ? above(room.door, 30) : null;
    }
    case "room-ready": {
      const inspect = ROOM_LAYOUTS.find((r) => sim.rooms[r.roomId]?.inspectionPending);
      if (inspect) return above(inspect.door, 30);
      const dirty = ROOM_LAYOUTS.find((r) => {
        const s = sim.rooms[r.roomId];
        return s && (s.status === "DIRTY" || s.status === "CLEANING");
      });
      if (!dirty) return null;
      const room = sim.rooms[dirty.roomId];
      if (room && room.bed === "stripped" && sim.carrying?.kind !== "linen") return linen;
      return above(dirty.door, 30);
    }
    case "wash":
      return { x: WING_POINTS.washer.x, y: 40 };
    default:
      return null;
  }
}
