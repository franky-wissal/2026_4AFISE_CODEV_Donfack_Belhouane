/**
 * API error model.
 *
 * Documented backend error envelope (docs/api-contracts.md §2):
 *   { error: { code, message, details? }, timestamp, requestId }
 *
 * Codes NETWORK_ERROR, TIMEOUT, ABORTED and INVALID_RESPONSE are produced by the
 * frontend only (no server response, or a response that breaks the contract).
 * They are never sent by the backend.
 */

export const DOCUMENTED_ERROR_CODES = [
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "CONFLICT",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INTERNAL_ERROR",
] as const;

export const CLIENT_ERROR_CODES = [
  "NETWORK_ERROR",
  "TIMEOUT",
  "ABORTED",
  "INVALID_RESPONSE",
] as const;

export type DocumentedErrorCode = (typeof DOCUMENTED_ERROR_CODES)[number];
export type ClientErrorCode = (typeof CLIENT_ERROR_CODES)[number];
/** Unknown codes are preserved as plain strings rather than discarded. */
export type ApiErrorCode = DocumentedErrorCode | ClientErrorCode | (string & {});

export interface ApiErrorInit {
  /** HTTP status; 0 when no response was received. */
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: Record<string, string>;
  requestId?: string;
  timestamp?: string;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: Record<string, string>;
  readonly requestId?: string;
  readonly timestamp?: string;

  constructor(init: ApiErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.requestId = init.requestId;
    this.timestamp = init.timestamp;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/**
 * Fallback code derived from the HTTP status.
 * The status is trusted first because the current backend filter maps some
 * 4xx statuses to VALIDATION_ERROR (docs/integration-issues.md INT-09).
 */
export function codeFromStatus(status: number): DocumentedErrorCode {
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status >= 500) return "INTERNAL_ERROR";
  return "VALIDATION_ERROR";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toDetails(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/**
 * Builds an ApiError from a non-2xx response body. Accepts the documented
 * envelope and degrades gracefully for anything else (HTML error page, empty body).
 */
export function apiErrorFromResponse(status: number, body: unknown): ApiError {
  const statusCode = codeFromStatus(status);
  if (isRecord(body) && isRecord(body.error)) {
    const err = body.error;
    const reportedCode = typeof err.code === "string" ? err.code : statusCode;
    // 401/403 must stay distinguishable even if the backend reports VALIDATION_ERROR.
    const code =
      (status === 401 || status === 403) && reportedCode === "VALIDATION_ERROR"
        ? statusCode
        : reportedCode;
    return new ApiError({
      status,
      code,
      message: typeof err.message === "string" ? err.message : `Erreur HTTP ${status}`,
      details: toDetails(err.details),
      requestId: typeof body.requestId === "string" ? body.requestId : undefined,
      timestamp: typeof body.timestamp === "string" ? body.timestamp : undefined,
    });
  }
  return new ApiError({ status, code: statusCode, message: `Erreur HTTP ${status}` });
}

const USER_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "Certaines informations sont invalides. Vérifiez le formulaire.",
  NOT_FOUND: "L'élément demandé est introuvable.",
  CONFLICT: "Cette action n'est pas possible dans l'état actuel de l'hôtel.",
  UNAUTHORIZED: "Votre session n'est pas authentifiée.",
  FORBIDDEN: "Vous n'avez pas les droits nécessaires pour cette action.",
  INTERNAL_ERROR: "Le serveur a rencontré une erreur. Réessayez plus tard.",
  NETWORK_ERROR: "Impossible de joindre le serveur. Vérifiez votre connexion.",
  TIMEOUT: "Le serveur met trop de temps à répondre.",
  ABORTED: "La requête a été annulée.",
  INVALID_RESPONSE: "La réponse du serveur n'a pas le format attendu.",
};

/** French message suitable for end users. */
export function getUserMessage(error: unknown): string {
  if (isApiError(error)) {
    return (
      USER_MESSAGES[error.code] ?? USER_MESSAGES[codeFromStatus(error.status)] ?? error.message
    );
  }
  return "Une erreur inattendue est survenue.";
}
