import type { GameEngine } from "./engine";
import type { SimState } from "./types";

/**
 * Commands exchanged between the game and the backend (docs/api-contracts.md §4.17).
 *
 * Every intent of the GameEngine that changes the hotel is a command: a name and
 * plain arguments. The browser applies it at once and queues it; the backend
 * replays the queue on its own copy of the state with the same engine. Both
 * sides then compare a checksum of the result.
 */
type ArgType = "string" | "integer" | "boolean" | readonly string[];

export const GAME_COMMANDS = {
  advance: ["integer"],
  startNextDay: [],
  guestAtDesk: ["string"],
  guestInRoom: ["string"],
  guestLeft: ["string"],
  beginService: [],
  endService: [],
  assignRoom: ["string", "string"],
  refuseGuest: ["string"],
  takeKey: [],
  handKey: ["string"],
  sendToRoom: ["string", "boolean"],
  answerDiscount: ["string", "boolean"],
  checkOut: ["string"],
  sendToLounge: ["string", "boolean"],
  preAssign: ["string", "string"],
  unassign: ["string"],
  doTask: ["string", "string"],
  repair: ["string"],
  takeFromStore: [["linen", "pillow", "water", "towels"]],
  putBack: [],
  startWash: [],
  cleanWc: [],
  pickLobbyTrash: ["integer"],
  inspectRoom: ["string"],
  repairWasher: [],
  buyStock: [["linen", "amenities"]],
  acceptRequest: ["string"],
  deliver: ["string"],
  answerInfo: ["string", "integer"],
  answerComplaint: ["string", ["apology", "gesture", "ignore"]],
  changeRoom: ["string", "string"],
  hire: ["string", ["morning", "evening"]],
  fire: ["string"],
  setShift: ["string", ["morning", "evening"]],
  setPriority: ["string", ["escort", "publicAreas", "requests"], "boolean"],
  build: ["string"],
  upgradeRoom: ["string"],
  cook: [],
  takeTray: [],
  serveTray: ["string"],
  guestAtTable: ["string"],
} as const satisfies Partial<Record<keyof GameEngine, readonly ArgType[]>>;

export type GameCommandName = keyof typeof GAME_COMMANDS;
export type GameCommandArg = string | number | boolean;

export interface GameCommand {
  name: GameCommandName;
  args: GameCommandArg[];
}

/** Most commands accepted in one batch. */
export const MAX_COMMANDS_PER_BATCH = 500;
const MAX_ADVANCE_MINUTES = 24 * 60;
const MAX_TEXT = 64;

function validArg(type: ArgType, value: unknown): value is GameCommandArg {
  if (type === "integer") return Number.isInteger(value) && (value as number) >= 0;
  if (type === "boolean") return typeof value === "boolean";
  if (typeof value !== "string" || value.length > MAX_TEXT) return false;
  // Ids index plain records of the state: names of Object.prototype are not ids.
  return type === "string" ? !(value in Object.prototype) : type.includes(value);
}

/** Checks a command received from the network; null when it is not a valid one. */
export function parseCommand(value: unknown): GameCommand | null {
  if (typeof value !== "object" || value === null) return null;
  const { name, args } = value as { name?: unknown; args?: unknown };
  if (typeof name !== "string" || !Object.prototype.hasOwnProperty.call(GAME_COMMANDS, name)) {
    return null;
  }
  const types: readonly ArgType[] = GAME_COMMANDS[name as GameCommandName];
  if (!Array.isArray(args) || args.length !== types.length) return null;
  if (!types.every((type, i) => validArg(type, args[i]))) return null;
  if (name === "advance" && (args[0] as number) > MAX_ADVANCE_MINUTES) return null;
  return { name: name as GameCommandName, args: args as GameCommandArg[] };
}

type AnyIntent = (...args: GameCommandArg[]) => unknown;

/** Applies a command. A refused intent changes nothing, exactly as in the game. */
export function applyCommand(engine: GameEngine, command: GameCommand): void {
  (engine[command.name] as AnyIntent)(...command.args);
}

/** Same engine, but every command is reported to `sink` before it is applied. */
export function recordCommands(
  engine: GameEngine,
  sink: (command: GameCommand) => void,
): GameEngine {
  const recorded: Record<string, unknown> = { ...engine };
  for (const name of Object.keys(GAME_COMMANDS) as GameCommandName[]) {
    const intent = engine[name] as AnyIntent;
    recorded[name] = (...args: GameCommandArg[]) => {
      sink({ name, args });
      return intent(...args);
    };
  }
  return recorded as unknown as GameEngine;
}

/* ------------------------------------------------------------ checksum */

/** JSON with sorted keys: the same hotel always gives the same text. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const fields = Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`);
    return `{${fields.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** 53-bit hash (cyrb53). Detects a divergence; it is not a security feature. */
export function stateChecksum(state: SimState): string {
  const text = canonical(state);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}
