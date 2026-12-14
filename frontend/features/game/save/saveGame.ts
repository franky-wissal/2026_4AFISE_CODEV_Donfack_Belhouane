import type { SimState } from "../sim/types";
import type { MissionProgress } from "../state/mission";

/**
 * Local saves (localStorage, demo mode). The save holds the real game state —
 * time, money, rooms, guests, reservations, requests, progression — plus the
 * director's position. The format is versioned and plain JSON so it can be
 * sent as is to the backend (M4, `PUT /game-sessions/:id/state`).
 */
export const SAVE_KEY = "hotel-empire:save:v1";
export const SAVE_VERSION = 1;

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

function isSave(value: unknown): value is SaveData {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<SaveData>;
  return (
    v.version === SAVE_VERSION &&
    typeof v.savedAt === "string" &&
    typeof v.sim === "object" &&
    v.sim !== null &&
    v.sim.version === 1 &&
    typeof v.sim.day === "number" &&
    typeof v.player?.x === "number" &&
    typeof v.mission?.missionId === "string"
  );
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
    return isSave(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  storage()?.removeItem(SAVE_KEY);
}
