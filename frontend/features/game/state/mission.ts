import type { InteractableId } from "../content/ids";
import type { SimState } from "../sim/types";

/**
 * Missions guide the director through the real game cycle (V6). A step is
 * completed either by using an object (`target`), by a game event (`event`,
 * e.g. "checked-in") or by a condition on the game state (`check`).
 * Missions follow one another.
 */
export interface MissionStep {
  id: string;
  label: string;
  target?: InteractableId;
  event?: string;
  check?: (sim: SimState) => boolean;
}

export interface MissionDefinition {
  id: string;
  title: string;
  steps: MissionStep[];
  completionText: string;
}

export interface MissionProgress {
  missionId: string;
  completed: string[];
  done: boolean;
}

export interface MissionUpdate {
  progress: MissionProgress;
  completedStep: MissionStep | null;
  missionCompleted: boolean;
}

export const FIRST_MISSION: MissionDefinition = {
  id: "premier-jour",
  title: "Premier jour",
  steps: [
    {
      id: "open-ledger",
      target: "ledger",
      label: "Consultez le registre : un client est attendu ce matin",
    },
    {
      id: "first-check-in",
      event: "checked-in",
      label: "Accueillez le client au comptoir et remettez-lui sa clé",
    },
    { id: "first-escort", event: "in-room", label: "Conduisez-le jusqu'à sa chambre" },
    { id: "first-request", event: "request-done", label: "Répondez à la demande d'un client" },
    { id: "first-day-end", event: "day-summary", label: "Terminez la journée (23 h)" },
  ],
  completionText:
    "Votre première journée de directrice est bouclée. Demain, les premiers départs !",
};

export const SECOND_MISSION: MissionDefinition = {
  id: "premiers-departs",
  title: "Les premiers départs",
  steps: [
    { id: "first-check-out", event: "checked-out", label: "Encaissez le départ d'un client" },
    { id: "first-cleaning", event: "room-ready", label: "Faites le ménage d'une chambre libérée" },
    { id: "first-wash", event: "wash", label: "Lancez une lessive à la lingerie" },
    {
      id: "five-guests",
      check: (sim) => sim.history.reduce((n, d) => n + d.arrivals, 0) + sim.today.arrivals >= 5,
      label: "Accueillez 5 clients au total",
    },
  ],
  completionText: "L'hôtel tourne ! Visez maintenant les étoiles.",
};

export const THIRD_MISSION: MissionDefinition = {
  id: "vers-les-etoiles",
  title: "Vers les étoiles",
  steps: [
    {
      id: "level-2",
      check: (sim) => sim.score >= 1_500,
      label: "Atteignez le niveau 2 (1 500 pts)",
    },
    { id: "stars-3", check: (sim) => sim.stars >= 3, label: "Obtenez 3 étoiles" },
    {
      id: "money-2500",
      check: (sim) => sim.money >= 250_000,
      label: "Réunissez 2 500 € en caisse",
    },
  ],
  completionText: "Bravo ! L'Hotel Empire gagne en renommée.",
};

export const MISSIONS: MissionDefinition[] = [FIRST_MISSION, SECOND_MISSION, THIRD_MISSION];

export function missionById(id: string): MissionDefinition {
  return MISSIONS.find((m) => m.id === id) ?? FIRST_MISSION;
}

export function nextMission(def: MissionDefinition): MissionDefinition | null {
  const i = MISSIONS.indexOf(def);
  return i >= 0 ? (MISSIONS[i + 1] ?? null) : null;
}

export function startMission(def: MissionDefinition): MissionProgress {
  return { missionId: def.id, completed: [], done: false };
}

export function currentStep(def: MissionDefinition, progress: MissionProgress): MissionStep | null {
  if (progress.done) return null;
  return def.steps.find((step) => !progress.completed.includes(step.id)) ?? null;
}

function complete(
  def: MissionDefinition,
  progress: MissionProgress,
  step: MissionStep,
): MissionUpdate {
  const completed = [...progress.completed, step.id];
  const done = completed.length === def.steps.length;
  return {
    progress: { ...progress, completed, done },
    completedStep: step,
    missionCompleted: done,
  };
}

const NONE = (progress: MissionProgress): MissionUpdate => ({
  progress,
  completedStep: null,
  missionCompleted: false,
});

/** Steps are sequential: only the current step's target advances the mission. */
export function applyInteraction(
  def: MissionDefinition,
  progress: MissionProgress,
  target: InteractableId,
): MissionUpdate {
  const step = currentStep(def, progress);
  if (!step || step.target !== target) return NONE(progress);
  return complete(def, progress, step);
}

export function applyEvent(
  def: MissionDefinition,
  progress: MissionProgress,
  event: string,
): MissionUpdate {
  const step = currentStep(def, progress);
  if (!step || step.event !== event) return NONE(progress);
  return complete(def, progress, step);
}

export function applyCheck(
  def: MissionDefinition,
  progress: MissionProgress,
  sim: SimState,
): MissionUpdate {
  const step = currentStep(def, progress);
  if (!step?.check || !step.check(sim)) return NONE(progress);
  return complete(def, progress, step);
}
