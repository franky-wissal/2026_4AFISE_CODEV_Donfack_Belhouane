/**
 * Read-only view of the hotel stored by the backend (docs/api-contracts.md §4).
 *
 * Only GET endpoints are used: they need no token (§3). Every request goes
 * through the shared HTTP client and the endpoint catalogue; no business rule
 * is computed here, only counts for display.
 */

import type { Hotel, HotelDay, Reservation, Room, RoomStatus } from "@/lib/shared";
import type { Decoder } from "./decoders";
import { endpoints } from "./endpoints";
import type { HttpClient } from "./http-client";
import { httpClient } from "./http-client";

/** Score returned by GET /api/scoring (backend ScoringUseCase). */
export interface HotelScore {
  score: number;
  level: number;
  reputationScore: number;
  guestSatisfaction: number;
  profitability: number;
  dailyObjectivesCompleted: number;
}

export interface HotelOverview {
  hotel: Hotel;
  rooms: Room[];
  reservations: Reservation[];
  /** Latest hotel day, or null when the backend has not recorded one yet. */
  day: HotelDay | null;
  score: HotelScore;
  /** Room counts by status, for display. */
  roomsByStatus: Partial<Record<RoomStatus, number>>;
  /** Percentage of rooms currently OCCUPIED (0 when there is no room). */
  occupancy: number;
}

/** GET /hotel-day answers an empty 200 body when no day exists yet. */
const nullableBody =
  <T>(): Decoder<T | null> =>
  (body) =>
    body === undefined || body === null || body === "" ? null : (body as T);

export function countByStatus(rooms: readonly Room[]): Partial<Record<RoomStatus, number>> {
  const counts: Partial<Record<RoomStatus, number>> = {};
  for (const room of rooms) counts[room.status] = (counts[room.status] ?? 0) + 1;
  return counts;
}

/**
 * Loads the overview of the first hotel returned by GET /hotels.
 * Resolves to null when the backend has no hotel yet; rejects with ApiError otherwise.
 */
export async function fetchHotelOverview(
  client: HttpClient = httpClient,
  signal?: AbortSignal,
): Promise<HotelOverview | null> {
  const hotels = await client.request<Hotel[]>({ path: endpoints.hotels.list.path, signal });
  const hotel = hotels[0];
  if (!hotel) return null;

  const query = { hotelId: hotel.id };
  const [rooms, reservations, day, score] = await Promise.all([
    client.request<Room[]>({ path: endpoints.rooms.list.path, query, signal }),
    client.request<Reservation[]>({ path: endpoints.reservations.list.path, query, signal }),
    client.request<HotelDay | null>({
      path: endpoints.hotelDay.get.path,
      query,
      signal,
      decode: nullableBody<HotelDay>(),
    }),
    client.request<HotelScore>({ path: endpoints.scoring.get.path, query, signal }),
  ]);

  const occupied = rooms.filter((room) => room.status === "OCCUPIED").length;
  return {
    hotel,
    rooms,
    reservations,
    day,
    score,
    roomsByStatus: countByStatus(rooms),
    occupancy: rooms.length === 0 ? 0 : Math.round((occupied / rooms.length) * 100),
  };
}
