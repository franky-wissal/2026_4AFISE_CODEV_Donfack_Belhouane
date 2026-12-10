import type { RoomStatus } from "@shared/enums";

/** Minimal room information the 2D map needs. Kept UI-only on purpose. */
export interface MapRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
}
