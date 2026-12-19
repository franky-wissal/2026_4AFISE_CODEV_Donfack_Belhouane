import { beforeEach, describe, expect, it, vi } from "vitest";
import { describeEndpoint, endpoints } from "@/lib/api/endpoints";
import { INTERACTIONS, interactionPrompt } from "@/features/game/content/interactables";
import { HUD_RESOURCES } from "@/features/game/content/hud";
import { clearSave, parseSave, readSave, SAVE_KEY, writeSave } from "@/features/game/save/saveGame";
import { createLocalEngine } from "@/features/game/sim/engine";
import { remainingTasks } from "@/features/game/sim/housekeeping";
import { RULES } from "@/features/game/sim/rules";
import { createSimState } from "@/features/game/sim/state";
import { createGameStore, START_MINUTE, type GameStore } from "@/features/game/state/gameStore";
import { ROOM_LAYOUTS } from "@/phaser/world/westWing";

function playingStore(opts: { saves?: boolean } = {}) {
  const engine = createLocalEngine(createSimState(42));
  const store = createGameStore({ engine, saves: opts.saves ?? false });
  store.actions.ready({ director: "data:image/png;base64,AAAA" });
  store.actions.start();
  return store;
}

/** Advances the clock one game minute at a time until the predicate holds. */
function until(store: GameStore, predicate: () => boolean, max = 3000) {
  for (let i = 0; i < max && !predicate(); i++) store.actions.tick(1);
  if (!predicate()) throw new Error("condition never met");
}

const press = (store: GameStore, focus: string | null, key = "e") => {
  store.actions.setFocus(focus);
  store.actions.handleKey(key);
};

/** The first guest walks up to the desk (what the Phaser world reports). */
function guestAtDesk(store: GameStore): string {
  until(store, () =>
    Object.values(store.getState().sim.guests).some((g) => g.state === "arriving"),
  );
  const guest = Object.values(store.getState().sim.guests).find((g) => g.state === "arriving");
  if (!guest) throw new Error("no guest");
  store.engine.guestAtDesk(guest.id);
  return guest.id;
}

/** Opens the desk with the guest: greeting dialogue, then the room choice. */
function openDesk(store: GameStore): void {
  press(store, "desk");
  for (let i = 0; i < 5 && store.getState().overlay?.kind === "dialogue"; i++) {
    store.actions.advanceDialogue();
  }
}

/** Full check-in through the real interactions (desk, key rack, desk). */
function checkIn(store: GameStore, roomId: string): string {
  const guestId = guestAtDesk(store);
  openDesk(store);
  expect(store.getState().overlay).toEqual({ kind: "desk", guestId });
  store.actions.chooseRoom(guestId, roomId);
  expect(store.getState().overlay).toBeNull();
  expect(store.getState().sim.rooms[roomId]?.status).toBe("RESERVED");
  press(store, "key-rack");
  expect(store.getState().sim.carrying).toEqual({ kind: "key", roomId });
  press(store, "desk");
  expect(store.getState().sim.rooms[roomId]?.status).toBe("OCCUPIED");
  return guestId;
}

beforeEach(() => window.localStorage.clear());

describe("game store — phases", () => {
  it("goes loading → title → playing and back to the title", () => {
    const store = createGameStore({ saves: false });
    const events = vi.fn();
    store.on(events);
    expect(store.getState().phase).toBe("loading");
    store.actions.start(); // ignored while loading
    expect(store.getState().phase).toBe("loading");
    store.actions.ready({});
    expect(store.getState().phase).toBe("title");
    expect(store.actions.handleKey("Enter")).toBe(true);
    expect(store.getState().phase).toBe("playing");
    expect(events).toHaveBeenCalledWith({ type: "started" });
    store.actions.returnToTitle();
    expect(store.getState()).toMatchObject({ phase: "title", overlay: null, focus: null });
  });

  it("starts a game on day 1 at 07:00 with 1 500 € and 2 stars", () => {
    const store = playingStore();
    expect(store.getState().minute).toBe(START_MINUTE);
    expect(store.getState().sim).toMatchObject({
      day: 1,
      minute: 7 * 60,
      money: 150_000,
      stars: 2,
    });
    for (const id of ["101", "102", "103", "104"]) {
      expect(store.getState().sim.rooms[id]).toMatchObject({ status: "VACANT", type: "STANDARD" });
    }
  });

  it("notifies subscribers and stops after unsubscribe", () => {
    const store = createGameStore({ saves: false });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.actions.ready({});
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.actions.start();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("game store — the reception", () => {
  it("does nothing with E when nothing is in reach", () => {
    const store = playingStore();
    expect(store.actions.handleKey("e")).toBe(true);
    expect(store.getState().overlay).toBeNull();
  });

  it("checks a guest in: greeting, room choice, key from the rack, key handed, escort", () => {
    const store = playingStore();
    press(store, "static:ledger"); // the first step of the mission
    store.actions.closeOverlay();
    const guestId = checkIn(store, "101");
    const overlay = store.getState().overlay;
    expect(overlay?.kind).toBe("dialogue");
    expect(overlay?.kind === "dialogue" ? overlay.choices?.length : 0).toBe(2);
    store.actions.choose(0);
    expect(store.getState().sim.guests[guestId]?.state).toBe("following");
    expect(store.getState().mission.completed).toContain("first-check-in");
  });

  it("refuses a dirty room and explains why", () => {
    const store = playingStore();
    const s = structuredClone(store.engine.getState());
    s.rooms["101"]!.status = "DIRTY";
    store.engine.load(s);
    const guestId = guestAtDesk(store);
    openDesk(store);
    store.actions.chooseRoom(guestId, "101");
    expect(store.getState().overlay).toEqual({ kind: "desk", guestId });
    expect(store.getState().toasts.at(-1)?.title).toBe("Chambre indisponible");
    expect(store.getState().sim.rooms["101"]?.status).toBe("DIRTY");
  });

  it("asks for the key before handing it", () => {
    const store = playingStore();
    const guestId = guestAtDesk(store);
    openDesk(store);
    store.actions.chooseRoom(guestId, "102");
    press(store, "desk");
    expect(store.getState().sim.rooms["102"]?.status).toBe("RESERVED");
    expect(store.getState().toasts.at(-1)?.title).toBe("La clé");
  });
});

describe("game store — a whole stay", () => {
  it("serves a request, closes the day, checks out, cleans the room and saves", () => {
    const store = playingStore({ saves: true });
    const guestId = checkIn(store, "101");
    store.actions.choose(1); // the guest goes alone
    store.engine.guestInRoom(guestId);

    // Evening request (scripted towels on day 1 if none came by itself).
    until(store, () =>
      Object.values(store.getState().sim.requests).some((r) => r.status === "open"),
    );
    const request = Object.values(store.getState().sim.requests).find((r) => r.status === "open")!;
    press(store, `guest:${request.guestId}`);
    expect(store.getState().overlay?.kind).toBe("dialogue");
    store.actions.choose(0);
    if (request.kind === "towels" || request.kind === "pillow") {
      store.actions.closeOverlay();
      press(store, "linen-shelf");
      const shelf = store.getState().overlay;
      const index =
        shelf?.kind === "dialogue"
          ? (shelf.choices ?? []).findIndex(
              (c) => c.action.type === "take" && c.action.item === request.kind,
            )
          : -1;
      store.actions.choose(index);
      press(store, `guest:${request.guestId}`);
    } else if (request.kind === "water") {
      store.actions.closeOverlay();
      press(store, "fridge");
      press(store, `guest:${request.guestId}`);
    } else if (request.kind === "repair") {
      store.actions.closeOverlay();
      press(store, `fixture:${request.roomId}:lamp`);
      store.actions.finishWork();
    }
    expect(store.getState().sim.requests[request.id]?.status).toBe("done");
    store.actions.closeOverlay();

    // 23:00: the summary, then the next morning (autosaved).
    until(store, () => store.getState().overlay?.kind === "summary");
    store.actions.nextDay();
    expect(store.getState().sim.day).toBe(2);
    expect(readSave()?.sim.day).toBe(2);

    // Check-out.
    until(store, () => store.getState().sim.guests[guestId]?.state === "to-checkout");
    store.engine.guestAtDesk(guestId);
    const before = store.getState().sim.money;
    press(store, "desk");
    for (let i = 0; i < 4 && store.getState().overlay?.kind === "dialogue"; i++) {
      const o = store.getState().overlay;
      if (o?.kind === "dialogue" && o.index === o.lines.length - 1 && o.choices?.length) {
        store.actions.choose(0);
      } else {
        store.actions.advanceDialogue();
      }
    }
    expect(store.getState().overlay).toEqual({ kind: "invoice", guestId });
    store.actions.collectPayment(guestId);
    expect(store.getState().sim.money).toBeGreaterThan(before);
    expect(store.getState().sim.rooms["101"]?.status).toBe("DIRTY");

    // Cleaning with real tasks at each fixture of the room.
    const room = ROOM_LAYOUTS.find((r) => r.roomId === "101")!;
    press(store, "linen-shelf");
    const shelf = store.getState().overlay;
    const kit =
      shelf?.kind === "dialogue"
        ? (shelf.choices ?? []).findIndex(
            (c) => c.action.type === "take" && c.action.item === "linen",
          )
        : -1;
    store.actions.choose(kit);
    expect(store.getState().sim.carrying?.kind).toBe("linen");
    for (
      let guard = 0;
      guard < 20 && remainingTasks(store.getState().sim.rooms["101"]!).length;
      guard++
    ) {
      for (const fixture of Object.keys(room.fixtures)) {
        press(store, `fixture:101:${fixture}`);
        if (store.getState().work) store.actions.finishWork();
        if (store.getState().overlay) store.actions.closeOverlay();
      }
    }
    expect(store.getState().sim.rooms["101"]?.status).toBe("CLEANING");
    press(store, "door:101");
    store.actions.finishWork();
    expect(store.getState().sim.rooms["101"]?.status).toBe("VACANT");
  });

  it("autosaves every game hour and resumes from the title screen", () => {
    const store = playingStore({ saves: true });
    store.actions.reportPlayer(-190, 120);
    store.actions.tick(60);
    const saved = readSave();
    expect(saved?.sim.minute).toBe(8 * 60);
    expect(saved?.player).toEqual({ x: -190, y: 120 });

    const other = createGameStore({ engine: createLocalEngine(createSimState(1)) });
    const events = vi.fn();
    other.on(events);
    other.actions.ready({});
    expect(other.getState().hasSave).toBe(true);
    other.actions.continueGame();
    expect(other.getState().phase).toBe("playing");
    expect(other.getState().sim.minute).toBe(8 * 60);
    expect(events).toHaveBeenCalledWith({ type: "loaded", player: { x: -190, y: 120 } });
  });

  it("ignores a corrupted save", () => {
    window.localStorage.setItem(SAVE_KEY, "{oops");
    expect(readSave()).toBeNull();
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 99 }));
    expect(readSave()).toBeNull();
  });
});

describe("game store — pause, clock and settings", () => {
  it("pauses with Escape and resumes with Escape", () => {
    const store = playingStore();
    store.actions.handleKey("Escape");
    expect(store.getState().overlay).toEqual({ kind: "pause" });
    store.actions.setFocus("static:ledger");
    store.actions.interact(); // blocked while paused
    expect(store.getState().overlay).toEqual({ kind: "pause" });
    store.actions.handleKey("Escape");
    expect(store.getState().overlay).toBeNull();
  });

  it("cycles the time speed with T", () => {
    const store = playingStore();
    expect(store.getState().speed).toBe(1);
    store.actions.handleKey("t");
    expect(store.getState().speed).toBe(2);
    store.actions.handleKey("t");
    store.actions.handleKey("t");
    expect(store.getState().speed).toBe(1);
  });

  it("opens the ledger panel, which completes the first objective", () => {
    const store = playingStore();
    press(store, "static:ledger");
    expect(store.getState().overlay).toEqual({ kind: "panel", id: "ledger" });
    expect(store.getState().mission.completed).toEqual(["open-ledger"]);
    store.actions.handleKey("Escape");
    expect(store.getState().overlay).toBeNull();
  });

  it("cancels a timed task with Escape without doing it", () => {
    const store = playingStore();
    const s = structuredClone(store.engine.getState());
    s.rooms["102"]!.status = "DIRTY";
    s.rooms["102"]!.dirty.sink = true;
    store.engine.load(s);
    press(store, "fixture:102:sink");
    expect(store.getState().work?.key).toBe("fixture:102:sink");
    store.actions.handleKey("Escape");
    expect(store.getState().work).toBeNull();
    expect(store.getState().sim.rooms["102"]?.dirty.sink).toBe(true);
  });

  it("resumes an interrupted cleaning after Escape and after Save & quit / Continue", () => {
    const store = playingStore({ saves: true });
    const s = structuredClone(store.engine.getState());
    const room = s.rooms["103"]!;
    room.status = "DIRTY";
    room.bed = "messy";
    room.towelsClean = false;
    room.dirty = { sink: true, toilet: true, shower: true, surfaces: true };
    room.trash = [0];
    store.engine.load(s);
    const left = () => remainingTasks(store.getState().sim.rooms["103"]!);

    press(store, "fixture:103:sink");
    store.actions.finishWork(); // sink done
    press(store, "fixture:103:shower");
    store.actions.handleKey("Escape"); // interrupted halfway
    expect(store.getState().work).toBeNull();
    expect(left()).toContain("shower");
    expect(left()).not.toContain("sink");
    expect(store.getState().sim.rooms["103"]?.status).toBe("CLEANING");
    const before = left();

    store.actions.returnToTitle(); // saves
    const other = createGameStore({ engine: createLocalEngine(createSimState(5)) });
    other.actions.ready({});
    other.actions.continueGame();
    expect(remainingTasks(other.getState().sim.rooms["103"]!)).toEqual(before);
    expect(other.getState().sim.rooms["103"]?.status).toBe("CLEANING");

    // Resume: the remaining tasks only, the room is free after the last one.
    press(other, "linen-shelf");
    const shelf = other.getState().overlay;
    const kit =
      shelf?.kind === "dialogue"
        ? (shelf.choices ?? []).findIndex(
            (c) => c.action.type === "take" && c.action.item === "linen",
          )
        : -1;
    other.actions.choose(kit);
    const fixtures = ["bed", "bed", "towels", "shower", "toilet", "desk", "trash-0"];
    for (const fixture of fixtures) {
      expect(other.getState().sim.rooms["103"]?.status).toBe("CLEANING");
      press(other, `fixture:103:${fixture}`);
      expect(other.getState().work).not.toBeNull();
      other.actions.finishWork();
    }
    expect(remainingTasks(other.getState().sim.rooms["103"]!)).toEqual([]);
    expect(other.getState().sim.rooms["103"]?.status).toBe("CLEANING");
    press(other, "door:103");
    other.actions.finishWork();
    expect(other.getState().sim.rooms["103"]?.status).toBe("VACANT");
  });

  it("updates settings", () => {
    const store = createGameStore({ saves: false });
    store.actions.updateSettings({ lighting: false });
    expect(store.getState().settings).toEqual({
      showControls: true,
      showQuestMarkers: true,
      lighting: false,
      sound: true,
      reducedMotion: false,
    });
  });

  it("keeps the clock speed in the rules file", () => {
    expect(RULES.time.msPerGameMinute).toBe(1000);
  });
});

describe("game content", () => {
  it("links every management object to documented endpoints only", () => {
    const documented = new Set(
      Object.values(endpoints).flatMap((group) => Object.values(group).map(describeEndpoint)),
    );
    for (const interaction of Object.values(INTERACTIONS)) {
      expect(interactionPrompt(interaction.id).length).toBeGreaterThan(3);
      if (interaction.kind !== "panel") continue;
      expect(interaction.panel.endpoints.length).toBeGreaterThan(0);
      for (const endpoint of interaction.panel.endpoints) {
        expect(documented.has(describeEndpoint(endpoint))).toBe(true);
      }
    }
  });

  it("puts reservations at the desk, staff at the board and finances on the computer", () => {
    const panel = (id: "ledger" | "staff-board" | "office-computer") => {
      const i = INTERACTIONS[id];
      return i.kind === "panel" ? i.panel.endpoints.map(describeEndpoint) : [];
    };
    expect(panel("ledger")).toContain("GET /api/reservations");
    expect(panel("staff-board")).toContain("GET /api/employees");
    expect(panel("office-computer")).toContain("POST /api/finance/daily-close");
  });

  it("names the documented backend source of every HUD value", () => {
    for (const resource of Object.values(HUD_RESOURCES)) {
      expect(resource.source).toMatch(/^GET \/api\//);
    }
  });
});

describe("local saves", () => {
  const valid = () => ({
    version: 2,
    savedAt: "2026-12-19T10:00:00.000Z",
    sim: createSimState(1),
    player: { x: 1, y: 2 },
    mission: { missionId: "m1" },
  });

  it("rejects anything that is not a usable save", () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave("save")).toBeNull();
    expect(parseSave({ ...valid(), version: 9 })).toBeNull();
    expect(parseSave({ ...valid(), savedAt: 3 })).toBeNull();
    expect(parseSave({ ...valid(), player: {} })).toBeNull();
    expect(parseSave({ ...valid(), mission: {} })).toBeNull();
    expect(parseSave({ ...valid(), sim: "broken" })).toBeNull();
  });

  it("defaults the speed and reads back what was written", () => {
    expect(parseSave(valid())?.speed).toBe(1);
    const { sim, player, mission } = valid();
    expect(writeSave({ sim, player, mission: mission as never, speed: 2 })).toBe(true);
    expect(readSave()).toMatchObject({ player, speed: 2 });
    window.localStorage.setItem(SAVE_KEY, "{not json");
    expect(readSave()).toBeNull();
    clearSave();
    expect(readSave()).toBeNull();
  });

  it("reports a failed write (full or blocked storage)", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { sim, player, mission } = valid();
    expect(writeSave({ sim, player, mission: mission as never, speed: 1 })).toBe(false);
    spy.mockRestore();
  });
});
