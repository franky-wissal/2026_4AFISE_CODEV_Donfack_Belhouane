import type { Result } from "./desk";
import { isBuilt, levelOf, spend, type Emit } from "./model";
import { RULES, type BuildItem } from "./rules";
import { cleanRoom, ROOM_DEFS, sortRoomOrder } from "./state";
import type { SimState } from "./types";

/**
 * ConstructionService (local, M3.7): the office computer's catalog. Works are
 * paid at the order and finish during the night: the extension is visible and
 * usable the next morning. Decorations and equipment without works apply at once.
 * Upgrading a room puts it out of order for a day.
 */
const fail = (reason: string): Result => ({ ok: false, reason });
const OK: Result = { ok: true };

export type CatalogState = "built" | "works" | "locked" | "available";

export interface CatalogEntry {
  id: string;
  item: BuildItem;
  state: CatalogState;
  /** Why it cannot be ordered yet (locked) — or null. */
  reason: string | null;
}

export function inWorks(s: SimState, id: string): boolean {
  return s.projects.some((p) => p.id === id);
}

export function lockReason(s: SimState, id: string): string | null {
  const item = RULES.build[id];
  if (!item) return "Inconnu";
  if (isBuilt(s, id)) return "Déjà construit";
  if (inWorks(s, id)) return "Travaux en cours";
  if (levelOf(s) < item.level) return `Niveau ${item.level} requis`;
  if (item.requires && !isBuilt(s, item.requires)) {
    return `Nécessite : ${RULES.build[item.requires]?.label ?? item.requires}`;
  }
  return null;
}

export function catalog(s: SimState): CatalogEntry[] {
  return Object.entries(RULES.build).map(([id, item]) => {
    const reason = lockReason(s, id);
    const state: CatalogState = isBuilt(s, id)
      ? "built"
      : inWorks(s, id)
        ? "works"
        : reason
          ? "locked"
          : "available";
    return { id, item, state, reason: state === "locked" ? reason : null };
  });
}

function finishItem(s: SimState, id: string): void {
  const item = RULES.build[id];
  if (!item) return;
  if (!s.built.includes(id)) s.built.push(id);
  if (item.room) {
    const def = ROOM_DEFS.find((r) => r.id === item.room?.id);
    if (def && !s.rooms[def.id]) {
      s.rooms[def.id] = cleanRoom(def.id, def.number, item.room.type);
      s.roomOrder.push(def.id);
      sortRoomOrder(s);
    }
  }
}

export function order(s: SimState, emit: Emit, id: string): Result {
  const item = RULES.build[id];
  if (!item) return fail("Élément inconnu.");
  const reason = lockReason(s, id);
  if (reason) return fail(reason);
  if (s.money < item.cost) return fail("Trésorerie insuffisante.");
  spend(s, emit, item.works ? `Travaux — ${item.label}` : `Achat — ${item.label}`, item.cost);
  if (item.works) {
    s.projects.push({ id, readyDay: s.day + 1 });
    emit({ type: "works-started", projectId: id });
    emit({ type: "notice", text: `${item.label} : travaux lancés, prêt demain matin.` });
  } else {
    finishItem(s, id);
    emit({ type: "built", projectId: id });
  }
  return OK;
}

/* ------------------------------------------------------------ room upgrade */

export function upgradeBlocker(s: SimState, roomId: string): string | null {
  const room = s.rooms[roomId];
  if (!room) return "Chambre inconnue.";
  if (room.type !== "STANDARD") return "Déjà rénovée.";
  if (levelOf(s) < RULES.upgrade.level) return `Niveau ${RULES.upgrade.level} requis`;
  if (room.status !== "VACANT" || room.broken) return "La chambre doit être propre et libre.";
  if (s.money < RULES.upgrade.cost) return "Trésorerie insuffisante.";
  return null;
}

/** Standard → Supérieure: the room is out of order until the works end. */
export function upgradeRoom(s: SimState, emit: Emit, roomId: string): Result {
  const blocker = upgradeBlocker(s, roomId);
  if (blocker) return fail(blocker);
  const room = s.rooms[roomId];
  if (!room) return fail("Chambre inconnue.");
  spend(s, emit, `Rénovation — chambre ${room.number} en Supérieure`, RULES.upgrade.cost);
  room.status = "OUT_OF_ORDER";
  room.worksUntilDay = s.day + RULES.upgrade.days;
  const id = `upgrade-${roomId}`;
  s.projects.push({ id, readyDay: s.day + RULES.upgrade.days, roomId });
  emit({ type: "works-started", projectId: id });
  return OK;
}

/** Morning: the works of the night are finished. */
export function finishProjects(s: SimState, emit: Emit): void {
  const ready = s.projects.filter((p) => p.readyDay <= s.day);
  s.projects = s.projects.filter((p) => p.readyDay > s.day);
  for (const project of ready) {
    if (project.roomId) {
      const room = s.rooms[project.roomId];
      if (room) {
        room.type = "SUPERIOR";
        room.status = "VACANT";
        room.worksUntilDay = null;
      }
    } else {
      finishItem(s, project.id);
    }
    emit({ type: "built", projectId: project.id });
  }
}

/* ------------------------------------------------------------ supplies */

export type StockKind = "linen" | "amenities";

export function buyStock(s: SimState, emit: Emit, kind: StockKind): Result {
  const lot = kind === "linen" ? RULES.stock.linenLot : RULES.stock.amenitiesLot;
  if (s.money < lot.cost) return fail("Trésorerie insuffisante.");
  if (kind === "linen") {
    s.laundry.clean += RULES.stock.linenLot.kits;
    spend(s, emit, `Linge neuf (${RULES.stock.linenLot.kits} kits)`, lot.cost);
  } else {
    s.stock.amenities += RULES.stock.amenitiesLot.units;
    spend(s, emit, `Produits d'accueil (${RULES.stock.amenitiesLot.units})`, lot.cost);
  }
  return OK;
}

/** Label of a finished project (toasts). */
export function projectLabel(id: string): string {
  if (id.startsWith("upgrade-")) return `Chambre ${id.slice(8)} rénovée (Supérieure)`;
  return RULES.build[id]?.label ?? id;
}
