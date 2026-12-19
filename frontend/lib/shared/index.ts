/**
 * Boundary for the repository's shared types (`shared/` at the repository root).
 *
 * `shared/` is the single source of truth for domain types (decision D-10): they
 * are re-exported here, never redefined. Only TYPES are imported, so nothing from
 * `shared/` reaches the browser bundle (shared/validation.ts needs zod, which the
 * frontend does not install). All application code imports from "@/lib/shared".
 */

export type { Hotel, HotelDay, Reservation, Room } from "../../../shared/entities";
export type { Money, ReservationStatus, RoomStatus } from "../../../shared/enums";
