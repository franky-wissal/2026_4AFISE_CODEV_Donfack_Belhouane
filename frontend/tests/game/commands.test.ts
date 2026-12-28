import { describe, expect, it } from "vitest";
import {
  applyCommand,
  GAME_COMMANDS,
  parseCommand,
  recordCommands,
  stateChecksum,
  type GameCommand,
} from "@shared/sim/commands";
import { createLocalEngine } from "@shared/sim/engine";
import { createSimState, migrateSimState } from "@shared/sim/state";
import type { SimState } from "@shared/sim/types";
import { createAutoplayer } from "./support/autoplayer";

describe("replay of the commands", () => {
  it("gives exactly the same hotel after 6 days, through JSON and small batches", () => {
    const start = createSimState(2026);
    let server = JSON.stringify(start);
    const queue: GameCommand[] = [];
    const engine = recordCommands(createLocalEngine(start), (command) => queue.push(command));
    const bot = createAutoplayer(engine, { hire: true, build: true });
    const used = new Set<string>();

    for (let day = 0; day < 6; day++) {
      bot.playDay();
      while (queue.length > 0) {
        const batch = queue.splice(0, 97);
        const replayed = createLocalEngine(migrateSimState(JSON.parse(server)) as SimState);
        for (const command of batch) {
          used.add(command.name);
          const received = parseCommand(JSON.parse(JSON.stringify(command)));
          expect(received).toEqual(command);
          applyCommand(replayed, received!);
        }
        server = JSON.stringify(replayed.getState());
      }
      expect(stateChecksum(JSON.parse(server) as SimState)).toBe(stateChecksum(engine.getState()));
    }
    expect(engine.getState().day).toBe(7);
    // The run is meaningful: check-ins, cleaning, growth and nights were played.
    for (const name of ["assignRoom", "checkOut", "doTask", "build", "startNextDay"]) {
      expect(used).toContain(name);
    }
  }, 60_000);

  it("covers every intent of the engine that changes the hotel", () => {
    const engine = createLocalEngine(createSimState(1));
    const others = ["getState", "subscribe", "onEvent", "load", "newGame"];
    const intents = Object.keys(engine).filter((name) => !others.includes(name));
    expect(Object.keys(GAME_COMMANDS).sort()).toEqual(intents.sort());
  });
});

describe("parseCommand", () => {
  it.each([
    [null],
    ["advance"],
    [{ name: "load", args: [{}] }],
    [{ name: "newGame", args: [1] }],
    [{ name: "constructor", args: [] }],
    [{ name: "advance" }],
    [{ name: "advance", args: [] }],
    [{ name: "advance", args: [1.5] }],
    [{ name: "advance", args: [-1] }],
    [{ name: "advance", args: [1441] }],
    [{ name: "assignRoom", args: ["g1", 101] }],
    [{ name: "assignRoom", args: ["__proto__", "101"] }],
    [{ name: "assignRoom", args: ["x".repeat(65), "101"] }],
    [{ name: "sendToRoom", args: ["g1", "yes"] }],
    [{ name: "buyStock", args: ["gold"] }],
    [{ name: "setPriority", args: ["e1", "salary", true] }],
  ])("refuses %j", (value) => {
    expect(parseCommand(value)).toBeNull();
  });
});

describe("stateChecksum", () => {
  it("ignores key order and undefined fields, sees any change", () => {
    const a = { b: 1, a: [1, { d: 2, c: 3 }] } as unknown as SimState;
    const b = { a: [1, { c: 3, d: 2, e: undefined }], b: 1 } as unknown as SimState;
    const c = { a: [1, { c: 3, d: 2.1 }], b: 1 } as unknown as SimState;
    expect(stateChecksum(a)).toBe(stateChecksum(b));
    expect(stateChecksum(a)).not.toBe(stateChecksum(c));
  });
});
