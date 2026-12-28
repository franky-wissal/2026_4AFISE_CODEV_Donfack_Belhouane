/**
 * Boundary for the repository's shared types (`shared/` at the repository root).
 *
 * `shared/` is the single source of truth for domain types (decision D-10): they
 * are re-exported here, never redefined. Only TYPES are imported here
 * (shared/validation.ts needs zod, which the frontend does not install); the only
 * shared code in the browser bundle is the rules engine, shared/sim. All application code imports from "@/lib/shared".
 */

export type {
  AuthResult,
  GameClientData,
  GameSaveDto,
  PlayCommandsDto,
  PlayCommandsResult,
  PlayerDto,
} from "../../../shared/dtos";
export type { Construction, Hotel, HotelDay, Reservation, Room } from "../../../shared/entities";
export type { Money, ReservationStatus, RoomStatus } from "../../../shared/enums";
