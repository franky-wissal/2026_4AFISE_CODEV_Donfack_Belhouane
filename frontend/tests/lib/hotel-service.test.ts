import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { countByStatus, fetchHotelOverview } from "@/lib/api/hotel-service";
import { createHttpClient } from "@/lib/api/http-client";
import type { Room } from "@/lib/shared";

const BASE = "http://backend.test/api";

const hotel = {
  id: "h1",
  name: "Grand Hôtel",
  address: "1 rue de la Paix",
  stars: 3,
  reputationScore: 64,
  budget: 1_250_000,
  currency: "EUR",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};
const room = (id: string, status: Room["status"]) => ({ id, hotelId: "h1", status }) as Room;
const score = {
  score: 1200,
  level: 2,
  reputationScore: 64,
  guestSatisfaction: 78,
  profitability: 1_250_000,
  dailyObjectivesCompleted: 3,
};

/** Fake backend: answers each path with the given body (undefined = empty 200). */
function backend(routes: Record<string, unknown>, status = 200) {
  routes = { "/constructions": [], ...routes };
  const fetchImpl = vi.fn((input: string) => {
    const url = new URL(input);
    const path = url.pathname.replace("/api", "");
    const body = routes[path];
    if (!(path in routes)) return Promise.resolve(new Response("", { status: 404 }));
    const text = body === undefined ? "" : JSON.stringify(body);
    return Promise.resolve(
      new Response(text, { status, headers: { "content-type": "application/json" } }),
    );
  });
  const client = createHttpClient({
    baseUrl: BASE,
    timeoutMs: 1000,
    tokenProvider: { getToken: () => null },
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { client, fetchImpl };
}

describe("fetchHotelOverview", () => {
  it("loads the first hotel and its rooms, reservations, day and score", async () => {
    const day = { id: "d1", hotelId: "h1", date: "2026-12-18", revenue: 50_000, expense: 20_000 };
    const { client, fetchImpl } = backend({
      "/hotels": [hotel, { ...hotel, id: "h2" }],
      "/rooms": [room("r1", "OCCUPIED"), room("r2", "VACANT"), room("r3", "OCCUPIED")],
      "/reservations": [{ id: "res1", status: "CONFIRMED" }],
      "/hotel-day": day,
      "/scoring": score,
    });

    const overview = await fetchHotelOverview(client);

    expect(overview).toMatchObject({
      hotel,
      day,
      score,
      roomsByStatus: { OCCUPIED: 2, VACANT: 1 },
      occupancy: 67,
    });
    expect(overview?.reservations).toHaveLength(1);
    const urls = fetchImpl.mock.calls.map(([u]) => u);
    expect(urls).toEqual([
      `${BASE}/hotels`,
      `${BASE}/rooms?hotelId=h1`,
      `${BASE}/reservations?hotelId=h1`,
      `${BASE}/hotel-day?hotelId=h1`,
      `${BASE}/scoring?hotelId=h1`,
      `${BASE}/constructions?hotelId=h1`,
    ]);
  });

  it("loads the hotel being played when it is known", async () => {
    const { client, fetchImpl } = backend({
      "/hotels/h2": { ...hotel, id: "h2" },
      "/rooms": [],
      "/reservations": [],
      "/scoring": score,
    });
    const overview = await fetchHotelOverview(client, undefined, "h2");
    expect(overview?.hotel.id).toBe("h2");
    expect(fetchImpl.mock.calls[1]![0]).toBe(`${BASE}/rooms?hotelId=h2`);
  });

  it("does not hide a failure of the hotel day", async () => {
    const { client } = backend({ "/hotels/h1": hotel }, 500);
    await expect(fetchHotelOverview(client, undefined, "h1")).rejects.toBeInstanceOf(ApiError);
  });

  it("accepts a missing hotel day and an hotel without rooms", async () => {
    const { client } = backend({
      "/hotels": [hotel],
      "/rooms": [],
      "/reservations": [],
      "/scoring": score,
    });
    const overview = await fetchHotelOverview(client);
    expect(overview?.day).toBeNull();
    expect(overview?.occupancy).toBe(0);
    expect(overview?.roomsByStatus).toEqual({});
  });

  it("resolves to null when the backend has no hotel", async () => {
    const { client, fetchImpl } = backend({ "/hotels": [] });
    await expect(fetchHotelOverview(client)).resolves.toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects with ApiError when the backend fails", async () => {
    const { client } = backend({ "/hotels": { statusCode: 500, error: "INTERNAL_ERROR" } }, 500);
    await expect(fetchHotelOverview(client)).rejects.toBeInstanceOf(ApiError);
  });
});

describe("countByStatus", () => {
  it("counts rooms per status", () => {
    expect(
      countByStatus([room("a", "DIRTY"), room("b", "DIRTY"), room("c", "MAINTENANCE")]),
    ).toEqual({
      DIRTY: 2,
      MAINTENANCE: 1,
    });
  });
});
