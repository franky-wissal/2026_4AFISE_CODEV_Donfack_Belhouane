/**
 * Catalogue of the backend endpoints documented in docs/api-contracts.md §4
 * (repository main @ 36d9beb, contract v1.0 draft).
 *
 * This is the ONLY place where endpoint paths are written. Do not add an entry
 * that is not in the contract (no invented endpoints). Resource services built
 * on top of this catalogue arrive in M3, once shared types are importable (INT-01).
 *
 * Known gaps, intentionally absent: RoomType endpoint (INT-04), POST /hotels (INT-13).
 */

import type { HttpMethod } from "./http-client";

export interface EndpointDefinition {
  method: HttpMethod;
  /** Path template; ":param" segments are filled with buildPath(). */
  path: string;
  /** Contract section, for traceability. */
  contract: string;
}

const endpoint = (method: HttpMethod, path: string, contract: string): EndpointDefinition => ({
  method,
  path,
  contract,
});

export const endpoints = {
  hotels: {
    list: endpoint("GET", "/hotels", "4.1"),
    get: endpoint("GET", "/hotels/:id", "4.1"),
  },
  rooms: {
    list: endpoint("GET", "/rooms", "4.2"),
    create: endpoint("POST", "/rooms", "4.2"),
    get: endpoint("GET", "/rooms/:id", "4.2"),
    update: endpoint("PATCH", "/rooms/:id", "4.2"),
    remove: endpoint("DELETE", "/rooms/:id", "4.2"),
  },
  reservations: {
    list: endpoint("GET", "/reservations", "4.3"),
    create: endpoint("POST", "/reservations", "4.3"),
    get: endpoint("GET", "/reservations/:id", "4.3"),
    /** Also used to cancel: body { status: "CANCELLED" }. */
    update: endpoint("PATCH", "/reservations/:id", "4.3"),
  },
  stay: {
    checkIn: endpoint("POST", "/check-in", "4.4"),
    checkOut: endpoint("POST", "/check-out", "4.4"),
  },
  guests: {
    list: endpoint("GET", "/guests", "4.5"),
    create: endpoint("POST", "/guests", "4.5"),
    get: endpoint("GET", "/guests/:id", "4.5"),
  },
  employees: {
    list: endpoint("GET", "/employees", "4.6"),
    create: endpoint("POST", "/employees", "4.6"),
    get: endpoint("GET", "/employees/:id", "4.6"),
    update: endpoint("PATCH", "/employees/:id", "4.6"),
  },
  tasks: {
    listForEmployee: endpoint("GET", "/employees/:id/tasks", "4.7"),
    assign: endpoint("POST", "/employees/:id/tasks", "4.7"),
    update: endpoint("PATCH", "/tasks/:id", "4.7"),
  },
  services: {
    list: endpoint("GET", "/services", "4.8"),
    create: endpoint("POST", "/services", "4.8"),
  },
  complaints: {
    list: endpoint("GET", "/complaints", "4.9"),
    create: endpoint("POST", "/complaints", "4.9"),
    update: endpoint("PATCH", "/complaints/:id", "4.9"),
  },
  finance: {
    listTransactions: endpoint("GET", "/finance/transactions", "4.10"),
    createTransaction: endpoint("POST", "/finance/transactions", "4.10"),
    dailyClose: endpoint("POST", "/finance/daily-close", "4.11"),
  },
  hotelDay: {
    get: endpoint("GET", "/hotel-day", "4.12"),
  },
  gameSession: {
    get: endpoint("GET", "/game-session", "4.13"),
    create: endpoint("POST", "/game-session", "4.13"),
    update: endpoint("PATCH", "/game-session/:id", "4.13"),
  },
  randomEvents: {
    trigger: endpoint("POST", "/random-events", "4.14"),
  },
  scoring: {
    get: endpoint("GET", "/scoring", "4.15"),
  },
  auth: {
    register: endpoint("POST", "/auth/register", "4.16"),
    login: endpoint("POST", "/auth/login", "4.16"),
    me: endpoint("GET", "/auth/me", "4.16"),
  },
  gameSaves: {
    create: endpoint("POST", "/game-saves", "4.17"),
    current: endpoint("GET", "/game-saves/current", "4.17"),
    play: endpoint("POST", "/game-saves/:id/commands", "4.17"),
  },
  constructions: {
    list: endpoint("GET", "/constructions", "4.18"),
  },
} as const;

/** Fills ":param" segments; every placeholder must be provided and is URL-encoded. */
export function buildPath(template: string, params: Record<string, string> = {}): string {
  return template.replace(/:([A-Za-z]+)/g, (_match, name: string) => {
    const value = params[name];
    if (value === undefined || value === "") {
      throw new Error(`Paramètre de chemin manquant : "${name}" pour ${template}`);
    }
    return encodeURIComponent(value);
  });
}

/** Human-readable reference, e.g. "GET /api/scoring". */
export function describeEndpoint(definition: EndpointDefinition): string {
  return `${definition.method} /api${definition.path}`;
}
