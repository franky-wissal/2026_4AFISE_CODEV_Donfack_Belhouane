import { addScore, earn, isBuilt, levelOf, rand, weighted, type Emit } from "./model";
import { restaurantOpen } from "./restaurant";
import { RULES } from "./rules";
import type { DailyObjective, RandomEventKind, SimState } from "./types";

/**
 * Progression (M3.9, local): three daily objectives drawn each morning, and the
 * random events that make every day a little different (from day 3).
 */

interface ObjectiveDef {
  id: string;
  label: (s: SimState) => string;
  /** Can this objective be drawn today? */
  when?: (s: SimState) => boolean;
  /** Checked every minute: reached? */
  check: (s: SimState) => boolean;
  /** Checked at the end of the day only (otherwise the objective just fails at 23:00). */
  atClose?: (s: SimState) => boolean;
}

const target = (s: SimState) => Math.max(2, Math.min(6, Math.round(s.roomOrder.length * 0.75)));

const OBJECTIVES: ObjectiveDef[] = [
  {
    id: "arrivals",
    label: (s) => `Accueillir ${target(s)} clients`,
    check: (s) => s.today.arrivals >= target(s),
  },
  {
    id: "clean",
    label: () => "Remettre 3 chambres en état",
    check: (s) => s.today.roomsCleaned >= 3,
  },
  {
    id: "requests",
    label: () => "Traiter 3 demandes dans les temps",
    check: (s) => s.today.requestsOnTime >= 3,
  },
  {
    id: "no-unserved",
    label: () => "Aucun client parti sans être servi",
    check: () => false,
    atClose: (s) => s.today.leftUnserved === 0 && s.today.arrivals > 0,
  },
  {
    id: "satisfaction",
    label: () => `Satisfaction moyenne des départs ≥ ${RULES.objectives.satisfactionTarget}`,
    check: () => false,
    atClose: (s) => {
      const v = s.today.satisfactionSamples;
      return (
        v.length > 0 &&
        v.reduce((a, b) => a + b, 0) / v.length >= RULES.objectives.satisfactionTarget
      );
    },
  },
  {
    id: "public",
    label: () => "Toilettes et hall propres à la fermeture",
    check: () => false,
    atClose: (s) => s.publicAreas.wcDirt === 0 && s.publicAreas.lobbyTrash.length === 0,
  },
  {
    id: "meals",
    label: () => "Servir 3 repas",
    when: (s) => restaurantOpen(s),
    check: (s) => s.today.mealsServed >= 3,
  },
  {
    id: "full",
    label: () => "Hôtel complet ce soir",
    when: (s) => s.stars >= 2.5,
    check: (s) => s.roomOrder.every((id) => s.rooms[id]?.status === "OCCUPIED"),
  },
];

function rewardOf(s: SimState): { points: number; bonus: number } {
  const i = Math.max(0, Math.min(levelOf(s) - 1, RULES.objectives.points.length - 1));
  return { points: RULES.objectives.points[i] ?? 100, bonus: RULES.objectives.bonus[i] ?? 0 };
}

/** Morning: three new objectives (never twice the same). */
export function drawObjectives(s: SimState): void {
  const pool = OBJECTIVES.filter((o) => !o.when || o.when(s));
  const chosen: DailyObjective[] = [];
  while (chosen.length < RULES.objectives.perDay && pool.length > 0) {
    const index = Math.floor(rand(s) * pool.length);
    const [def] = pool.splice(index, 1);
    if (!def) break;
    const { points, bonus } = rewardOf(s);
    chosen.push({ id: def.id, label: def.label(s), points, bonus, done: false, failed: false });
  }
  s.objectives = chosen;
}

function reward(s: SimState, emit: Emit, objective: DailyObjective): void {
  objective.done = true;
  addScore(s, emit, objective.points, `Objectif : ${objective.label}`);
  if (objective.bonus > 0) earn(s, emit, `Prime d'objectif — ${objective.label}`, objective.bonus);
  emit({ type: "objective-done", objectiveId: objective.id });
}

/** Every minute: objectives reached during the day. */
export function updateObjectives(s: SimState, emit: Emit): void {
  for (const objective of s.objectives) {
    if (objective.done || objective.failed) continue;
    const def = OBJECTIVES.find((o) => o.id === objective.id);
    if (def?.check(s)) reward(s, emit, objective);
  }
}

/** 23:00: objectives checked at closing, the others fail. */
export function closeObjectives(s: SimState, emit: Emit): void {
  for (const objective of s.objectives) {
    if (objective.done || objective.failed) continue;
    const def = OBJECTIVES.find((o) => o.id === objective.id);
    if (def?.atClose?.(s)) reward(s, emit, objective);
    else objective.failed = true;
  }
}

/* ------------------------------------------------------------ random events */

export const EVENT_TEXT: Record<RandomEventKind, string> = {
  critic: "Rumeur : un critique voyage incognito aujourd'hui. Soignez chaque client !",
  leak: "Fuite d'eau ! Une chambre est hors service jusqu'à la réparation du lavabo.",
  group: "Un petit groupe de touristes passera cet après-midi, sans réservation.",
  washer: "Le lave-linge est en panne : réparez-le avant de lancer une lessive.",
  festival: "Festival en ville : plus de clients que d'habitude aujourd'hui.",
};

/**
 * Morning: maybe one random event (from day 3). Must run before `planDay`,
 * which reads today's events (critic, group, festival).
 */
export function rollEvent(s: SimState, emit: Emit): void {
  s.events = s.events.filter((e) => e.day >= s.day - 1);
  if (s.day < RULES.events.fromDay || rand(s) >= RULES.events.chancePerDay) return;
  let kind = weighted(s, RULES.events.weights) as RandomEventKind;
  if (kind === "washer" && s.washerBroken) kind = "festival";
  if (kind === "leak") {
    const candidates = s.roomOrder.filter((id) => {
      const r = s.rooms[id];
      return r && !r.broken && (r.status === "VACANT" || r.status === "DIRTY");
    });
    const roomId = candidates[Math.floor(rand(s) * candidates.length)];
    const room = roomId ? s.rooms[roomId] : undefined;
    if (!room) return;
    room.broken = "leak";
  }
  if (kind === "washer") s.washerBroken = true;
  const text = EVENT_TEXT[kind];
  s.events.push({ kind, day: s.day, text });
  emit({ type: "random-event", kind, text });
}

export function todaysEvent(s: SimState) {
  return s.events.find((e) => e.day === s.day);
}

/* ------------------------------------------------------------ vending */

/** End of day: the vending machine's takings. */
export function vendingTakings(s: SimState, emit: Emit, guests: number): void {
  if (!isBuilt(s, "vending") || guests === 0) return;
  earn(s, emit, "Distributeur de boissons", guests * RULES.vending.perGuestPerDay);
}
