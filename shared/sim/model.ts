import { MINUTES_PER_DAY, RULES } from "./rules";
import type { DayStats, Guest, Room, SimEvent, SimState } from "./types";

/**
 * Small shared helpers of the simulation services: time, randomness, money,
 * score. Every service is a set of functions `(state, emit, …) => result`
 * that mutate a draft of the state (the store clones it before each update).
 */
export type Emit = (event: SimEvent) => void;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Absolute game minute since day 1, 00:00. */
export const absNow = (s: SimState) => (s.day - 1) * MINUTES_PER_DAY + s.minute;
export const absAt = (day: number, minute: number) => (day - 1) * MINUTES_PER_DAY + minute;

/* ------------------------------------------------------------ randomness */

/** Seeded generator (mulberry32) kept in the state, so a save replays the same way. */
export function rand(s: SimState): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(s: SimState, min: number, max: number): number {
  return min + Math.floor(rand(s) * (max - min + 1));
}

export function pick<T>(s: SimState, items: readonly T[]): T {
  const item = items[Math.floor(rand(s) * items.length)];
  if (item === undefined) throw new Error("pick() on an empty list");
  return item;
}

export function weighted(s: SimState, weights: Record<string, number>): string {
  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = rand(s) * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r < 0) return key;
  }
  return entries[entries.length - 1]?.[0] ?? "";
}

export function nextId(s: SimState, prefix: string): string {
  s.seq += 1;
  return `${prefix}${s.seq}`;
}

/* ------------------------------------------------------------ economy */

export function emptyDay(day: number): DayStats {
  return {
    day,
    revenue: [],
    expenses: [],
    arrivals: 0,
    departures: 0,
    refused: 0,
    leftUnserved: 0,
    requestsDone: 0,
    requestsOnTime: 0,
    requestsExpired: 0,
    roomsNotReady: 0,
    roomsCleaned: 0,
    mealsServed: 0,
    satisfactionSamples: [],
    scoreGained: 0,
    scoreLines: [],
  };
}

export function earn(s: SimState, emit: Emit, label: string, amount: number): void {
  if (amount <= 0) return;
  s.money += amount;
  s.today.revenue.push({ label, amount });
  emit({ type: "money", delta: amount, reason: label });
}

export function spend(s: SimState, emit: Emit, label: string, amount: number): void {
  if (amount <= 0) return;
  s.money -= amount;
  s.today.expenses.push({ label, amount });
  emit({ type: "money", delta: -amount, reason: label });
}

export function levelFor(score: number): number {
  let level = 1;
  RULES.levels.forEach((threshold, i) => {
    if (score >= threshold) level = i + 1;
  });
  return level;
}

/**
 * Adds (or removes) points. When `by` names an employee, a gain is halved
 * (design §6.4: delegating frees time but earns fewer points); penalties are not.
 */
export function addScore(
  s: SimState,
  emit: Emit,
  delta: number,
  reason: string,
  refs: { guestId?: string; roomId?: string; by?: string | null } = {},
): void {
  const { by, ...ids } = refs;
  const staff = by ? s.staff[by] : undefined;
  const points = staff && delta > 0 ? Math.round(delta * RULES.score.staffShare) : delta;
  const label = staff && delta > 0 ? `${reason} (${staff.name})` : reason;
  const before = levelFor(s.score);
  s.score = Math.max(0, s.score + points);
  s.today.scoreGained += points;
  const line = s.today.scoreLines.find((l) => l.label === label);
  if (line) line.amount += points;
  else s.today.scoreLines.push({ label, amount: points });
  emit({ type: "score", delta: points, reason: label, ...ids });
  const after = levelFor(s.score);
  if (after > before) emit({ type: "level-up", level: after });
}

/** True when the extension or purchase `id` is built (works finished). */
export function isBuilt(s: SimState, id: string): boolean {
  return s.built.includes(id);
}

/** Current level of the player (from the score). */
export function levelOf(s: SimState): number {
  return levelFor(s.score);
}

export function changeSatisfaction(guest: Guest, delta: number): void {
  guest.satisfaction = clamp(guest.satisfaction + delta, 0, 100);
}

/* ------------------------------------------------------------ guests */

export function setGuestState(guest: Guest, state: Guest["state"]): void {
  guest.state = state;
  guest.waited = 0;
}

/** Guests currently inside the hotel (or about to walk in). */
export function presentGuests(s: SimState): Guest[] {
  return Object.values(s.guests).filter(
    (g) => g.state !== "expected" && g.state !== "gone" && g.state !== "away",
  );
}

export function guestOfRoom(s: SimState, room: Room): Guest | undefined {
  return room.occupantId ? s.guests[room.occupantId] : undefined;
}

export function roomList(s: SimState): Room[] {
  return s.roomOrder.map((id) => s.rooms[id]).filter((r): r is Room => r !== undefined);
}
