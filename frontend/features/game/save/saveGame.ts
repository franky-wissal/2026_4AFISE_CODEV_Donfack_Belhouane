import { migrateSimState } from "../sim/state";
import type { SimState } from "../sim/types";
import type { MissionProgress } from "../state/mission";

/**
 * Local saves (localStorage, demo mode). The save holds the real game state —
 * time, money, rooms, guests, reservations, requests, progression — plus the
 * director's position. The format is versioned and plain JSON so it can be
 * sent as is to the backend (M4, `PUT /game-sessions/:id/state`).
 */
export const SAVE_KEY = "hotel-empire:save:v1";
/**
 * Version 2 (M3.6–M3.9): staff, construction, restaurant, objectives. Saves of
 * version 1 are migrated when read (nothing is lost, new features start empty).
 */
export const SAVE_VERSION = 2;

export interface SaveData {
  version: typeof SAVE_VERSION;
  savedAt: string;
  sim: SimState;
  player: { x: number; y: number };
  mission: MissionProgress;
  speed: number;
}

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Checks (and migrates) a parsed save; null when it is not a usable save. */
export function parseSave(value: unknown): SaveData | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<Omit<SaveData, "version">> & { version?: number };
  if (v.version !== 1 && v.version !== SAVE_VERSION) return null;
  if (typeof v.savedAt !== "string") return null;
  if (typeof v.player?.x !== "number" || typeof v.mission?.missionId !== "string") return null;
  const sim = migrateSimState(v.sim);
  if (!sim) return null;
  return {
    version: SAVE_VERSION,
    savedAt: v.savedAt,
    sim,
    player: v.player,
    mission: v.mission,
    speed: typeof v.speed === "number" ? v.speed : 1,
  };
}

export function writeSave(data: Omit<SaveData, "version" | "savedAt">): boolean {
  const store = storage();
  if (!store) return false;
  try {
    const save: SaveData = { version: SAVE_VERSION, savedAt: new Date().toISOString(), ...data };
    store.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function readSave(): SaveData | null {
  const raw = storage()?.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parseSave(parsed);
  } catch {
    return null;
  }
}

export function clearSave(): void {
  storage()?.removeItem(SAVE_KEY);
}
