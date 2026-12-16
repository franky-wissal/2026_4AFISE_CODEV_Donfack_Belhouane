import { describe, expect, it } from "vitest";
import { createSimState } from "@/features/game/sim/state";
import {
  applyCheck,
  applyEvent,
  applyInteraction,
  currentStep,
  FIRST_MISSION,
  MISSIONS,
  nextMission,
  startMission,
  THIRD_MISSION,
} from "@/features/game/state/mission";
import { ambienceAt, daylightAt, formatClock, periodAt } from "@/phaser/world/ambience";

describe("missions", () => {
  it("starts with the ledger, then follows the real game events in order", () => {
    let progress = startMission(FIRST_MISSION);
    expect(currentStep(FIRST_MISSION, progress)?.target).toBe("ledger");
    expect(applyInteraction(FIRST_MISSION, progress, "office-computer").completedStep).toBeNull();
    expect(applyEvent(FIRST_MISSION, progress, "checked-in").completedStep).toBeNull();

    progress = applyInteraction(FIRST_MISSION, progress, "ledger").progress;
    for (const [i, step] of FIRST_MISSION.steps.slice(1).entries()) {
      const wrong = applyEvent(FIRST_MISSION, progress, "nothing");
      expect(wrong.progress).toBe(progress);
      const update = applyEvent(FIRST_MISSION, progress, step.event ?? "");
      expect(update.completedStep?.id).toBe(step.id);
      expect(update.missionCompleted).toBe(i === FIRST_MISSION.steps.length - 2);
      progress = update.progress;
    }
    expect(progress.done).toBe(true);
    expect(currentStep(FIRST_MISSION, progress)).toBeNull();
  });

  it("chains the missions and checks goals on the game state", () => {
    expect(nextMission(FIRST_MISSION)).toBe(MISSIONS[1]);
    expect(nextMission(THIRD_MISSION)?.id).toBe("premiere-recrue");
    expect(nextMission(MISSIONS[MISSIONS.length - 1] as typeof THIRD_MISSION)).toBeNull();
    const sim = createSimState(1);
    const progress = startMission(THIRD_MISSION);
    expect(applyCheck(THIRD_MISSION, progress, sim).completedStep).toBeNull();
    expect(applyCheck(THIRD_MISSION, progress, { ...sim, score: 1_600 }).completedStep?.id).toBe(
      "level-2",
    );
  });
});

describe("ambience and clock", () => {
  it("formats the clock", () => {
    expect(formatClock(8 * 60 + 5)).toBe("08:05");
    expect(formatClock(24 * 60 + 61)).toBe("01:01");
    expect(formatClock(-1)).toBe("23:59");
  });

  it("follows a day/night curve", () => {
    expect(daylightAt(3 * 60)).toBe(0);
    expect(daylightAt(12 * 60)).toBe(1);
    expect(daylightAt(6.75 * 60)).toBeCloseTo(0.5);
    expect(daylightAt(19 * 60)).toBeCloseTo(0.5);
    expect(ambienceAt(23 * 60).darkness).toBeGreaterThan(ambienceAt(12 * 60).darkness);
    expect(ambienceAt(12 * 60).shafts).toBeGreaterThan(0);
    expect(ambienceAt(2 * 60).shafts).toBe(0);
  });

  it("names the periods of the day", () => {
    expect(periodAt(8 * 60)).toBe("Matin");
    expect(periodAt(14 * 60)).toBe("Après-midi");
    expect(periodAt(19 * 60)).toBe("Soir");
    expect(periodAt(23 * 60)).toBe("Nuit");
  });
});
