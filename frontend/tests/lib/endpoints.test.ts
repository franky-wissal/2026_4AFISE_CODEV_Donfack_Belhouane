import { describe, expect, it } from "vitest";
import { buildPath, describeEndpoint, endpoints } from "@/lib/api/endpoints";

const allEndpoints = Object.values(endpoints).flatMap((group) => Object.values(group));

describe("endpoint catalogue", () => {
  it("contains only the paths documented in docs/api-contracts.md §4", () => {
    const documented = new Set([
      "GET /hotels",
      "GET /hotels/:id",
      "GET /rooms",
      "POST /rooms",
      "GET /rooms/:id",
      "PATCH /rooms/:id",
      "DELETE /rooms/:id",
      "GET /reservations",
      "POST /reservations",
      "GET /reservations/:id",
      "PATCH /reservations/:id",
      "POST /check-in",
      "POST /check-out",
      "GET /guests",
      "POST /guests",
      "GET /guests/:id",
      "GET /employees",
      "POST /employees",
      "GET /employees/:id",
      "PATCH /employees/:id",
      "GET /employees/:id/tasks",
      "POST /employees/:id/tasks",
      "PATCH /tasks/:id",
      "GET /services",
      "POST /services",
      "GET /complaints",
      "POST /complaints",
      "PATCH /complaints/:id",
      "GET /finance/transactions",
      "POST /finance/transactions",
      "POST /finance/daily-close",
      "GET /hotel-day",
      "GET /game-session",
      "POST /game-session",
      "PATCH /game-session/:id",
      "POST /random-events",
      "GET /scoring",
      "POST /auth/register",
      "POST /auth/login",
      "GET /auth/me",
      "POST /game-saves",
      "GET /game-saves/current",
      "POST /game-saves/:id/commands",
      "GET /constructions",
    ]);
    const actual = allEndpoints.map((e) => `${e.method} ${e.path}`);
    expect(new Set(actual)).toEqual(documented);
    expect(actual).toHaveLength(documented.size);
  });

  it("does not include known undocumented endpoints", () => {
    const paths = allEndpoints.map((e) => e.path);
    expect(paths).not.toContain("/reservations/:id/cancel");
    expect(paths).not.toContain("/tasks/:id/complete");
    expect(paths).not.toContain("/room-types");
  });
});

describe("buildPath", () => {
  it("fills and encodes parameters", () => {
    expect(buildPath(endpoints.tasks.assign.path, { id: "a b" })).toBe("/employees/a%20b/tasks");
  });

  it("throws when a parameter is missing", () => {
    expect(() => buildPath(endpoints.rooms.get.path)).toThrow();
  });
});

describe("describeEndpoint", () => {
  it("formats method and full path", () => {
    expect(describeEndpoint(endpoints.scoring.get)).toBe("GET /api/scoring");
  });
});
