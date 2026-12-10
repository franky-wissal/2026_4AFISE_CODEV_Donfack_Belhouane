import type { RoomStatus } from "@shared/enums";

export type RoomTypeName = "Standard" | "Confort" | "Suite";

/**
 * Minimal room information the 2D scene needs. Kept UI-only: the scene paints
 * what it receives and never decides a status.
 */
export interface MapRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  typeName: RoomTypeName;
  guestName: string | null;
  cleanliness: number;
  pricePerNightCents: number;
}

/** A character the scene may animate. `receptionist` stays behind the desk. */
export type WalkerKind =
  | "guest"
  | "housekeeper"
  | "maintenance"
  | "receptionist"
  | "waiter"
  | "chef";

/**
 * One ambient walk the scene can play. The scene owns *when* and *how* the
 * character moves; the roster only says who goes to which room. This is pure
 * staging data, not a business rule: no status, price or score is derived here.
 */
export interface MapWalker {
  kind: WalkerKind;
  roomId: string;
  /** Name shown in the event ticker, e.g. "Fatou Diallo". */
  label: string;
}

/** Payload of `walker:arrive`, emitted when a character reaches a room. */
export interface WalkerArrival {
  kind: WalkerKind;
  roomId: string;
  roomNumber: string;
  label: string;
}

/** Payload of `clock:tick`, emitted every in-game minute tick. */
export interface GameClock {
  /** Minutes since midnight, 0–1439. */
  minutes: number;
  /** Demo day number, kept fixed so the HUD matches the dataset. */
  day: number;
}
