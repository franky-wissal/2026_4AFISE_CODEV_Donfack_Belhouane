/**
 * Success-body decoders.
 *
 * The contract does not settle whether successful responses are raw bodies or
 * wrapped in ApiResponse<T> (docs/integration-issues.md INT-03). Each endpoint
 * call therefore states explicitly how its body is decoded — the client never
 * assumes a single envelope.
 *
 * Note: decoders check the *envelope* shape only. They do not validate the
 * domain payload, because shared types/schemas are not importable yet (INT-01).
 */

import { ApiError } from "./errors";

export type Decoder<T> = (body: unknown, status: number) => T;

function invalid(status: number, message: string): ApiError {
  return new ApiError({ status, code: "INVALID_RESPONSE", message });
}

/** Raw body, as written in docs/api-contracts.md §4 (default). */
export function rawBody<T>(): Decoder<T> {
  return (body, status) => {
    if (body === undefined)
      throw invalid(status, "Réponse vide alors qu'un contenu était attendu.");
    return body as T;
  };
}

/** Body wrapped as ApiResponse<T> = { data, timestamp, requestId } (shared/dtos.ts). */
export function wrappedBody<T>(): Decoder<T> {
  return (body, status) => {
    if (typeof body !== "object" || body === null || !("data" in body)) {
      throw invalid(status, "Enveloppe ApiResponse attendue (champ « data » manquant).");
    }
    return (body as { data: T }).data;
  };
}

/** 204 No Content (e.g. DELETE /rooms/:id). */
export function noContent(): Decoder<void> {
  return () => undefined;
}
