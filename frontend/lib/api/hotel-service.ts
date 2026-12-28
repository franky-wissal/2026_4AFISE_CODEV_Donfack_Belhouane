/**
 * Read-only view of the hotel stored by the backend (docs/api-contracts.md §4).
 *
 * Only GET endpoints are used: they need no token (§3). Every request goes
 * through the shared HTTP client and the endpoint catalogue; no business rule
 * is computed here, only counts for display.
 */

import type { Construction, Hotel, HotelDay, Reservation, Room, RoomStatus } from "@/lib/shared";
import { buildPath, endpoints } from "./endpoints";
import { isApiError } from "./errors";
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
  constructions: Construction[];
  /** Room counts by status, for display. */
  roomsByStatus: Partial<Record<RoomStatus, number>>;
  /** Percentage of rooms currently OCCUPIED (0 when there is no room). */
  occupancy: number;
}

/** GET /hotel-day answers 404 when no day exists yet. */
const nullWhenMissing = (error: unknown): null => {
  if (isApiError(error) && error.status === 404) return null;
  throw error;
};

export function countByStatus(rooms: readonly Room[]): Partial<Record<RoomStatus, number>> {
  const counts: Partial<Record<RoomStatus, number>> = {};
  for (const room of rooms) counts[room.status] = (counts[room.status] ?? 0) + 1;
  return counts;
}

/**
 * Loads the overview of a hotel: the one being played, else the first one.
 * Resolves to null when the backend has no hotel yet; rejects with ApiError otherwise.
 */
export async function fetchHotelOverview(
  client: HttpClient = httpClient,
  signal?: AbortSignal,
  hotelId?: string | null,
): Promise<HotelOverview | null> {
  const hotel = hotelId
    ? await client.request<Hotel>({
        path: buildPath(endpoints.hotels.get.path, { id: hotelId }),
        signal,
      })
    : (await client.request<Hotel[]>({ path: endpoints.hotels.list.path, signal }))[0];
  if (!hotel) return null;

  const query = { hotelId: hotel.id };
  const [rooms, reservations, day, score, constructions] = await Promise.all([
    client.request<Room[]>({ path: endpoints.rooms.list.path, query, signal }),
    client.request<Reservation[]>({ path: endpoints.reservations.list.path, query, signal }),
    client
      .request<HotelDay>({ path: endpoints.hotelDay.get.path, query, signal })
      .catch(nullWhenMissing),
    client.request<HotelScore>({ path: endpoints.scoring.get.path, query, signal }),
    client.request<Construction[]>({ path: endpoints.constructions.list.path, query, signal }),
  ]);

  const occupied = rooms.filter((room) => room.status === "OCCUPIED").length;
  return {
    hotel,
    rooms,
    reservations,
    day,
    score,
    constructions,
    roomsByStatus: countByStatus(rooms),
    occupancy: rooms.length === 0 ? 0 : Math.round((occupied / rooms.length) * 100),
  };
}
