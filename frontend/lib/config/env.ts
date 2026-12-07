/**
 * Typed access to public environment variables.
 *
 * NEXT_PUBLIC_* variables must be read with a literal `process.env.NAME`
 * expression so Next.js can inline them in the browser bundle.
 */

export const DEFAULT_API_URL = "http://localhost:3001/api";
export const DEFAULT_API_TIMEOUT_MS = 10_000;

export interface PublicEnv {
  /** Backend REST base URL, without trailing slash (e.g. http://localhost:3001/api). */
  apiUrl: string;
  /** True when NEXT_PUBLIC_API_URL was provided explicitly. */
  apiUrlConfigured: boolean;
  /** Timeout applied to each API request, in milliseconds. */
  apiTimeoutMs: number;
  /** Reserved for MSW (M3). Always read, never acted upon in M1. */
  apiMocking: "enabled" | "disabled";
}

export interface RawPublicEnv {
  NEXT_PUBLIC_API_URL?: string;
  NEXT_PUBLIC_API_TIMEOUT_MS?: string;
  NEXT_PUBLIC_API_MOCKING?: string;
}

export class EnvConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvConfigError";
  }
}

function normaliseApiUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new EnvConfigError(`NEXT_PUBLIC_API_URL n'est pas une URL valide : "${value}"`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new EnvConfigError(`NEXT_PUBLIC_API_URL doit utiliser http ou https : "${value}"`);
  }
  return value.replace(/\/+$/, "");
}

function parseTimeout(value: string | undefined): number {
  if (value === undefined || value.trim() === "") return DEFAULT_API_TIMEOUT_MS;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new EnvConfigError(
      `NEXT_PUBLIC_API_TIMEOUT_MS doit être un entier positif : "${value}"`,
    );
  }
  return parsed;
}

/** Pure parser, exported for tests. */
export function parsePublicEnv(raw: RawPublicEnv): PublicEnv {
  const rawUrl = raw.NEXT_PUBLIC_API_URL?.trim();
  return {
    apiUrl: normaliseApiUrl(rawUrl || DEFAULT_API_URL),
    apiUrlConfigured: Boolean(rawUrl),
    apiTimeoutMs: parseTimeout(raw.NEXT_PUBLIC_API_TIMEOUT_MS),
    apiMocking: raw.NEXT_PUBLIC_API_MOCKING === "enabled" ? "enabled" : "disabled",
  };
}

export const env: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_API_TIMEOUT_MS: process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
  NEXT_PUBLIC_API_MOCKING: process.env.NEXT_PUBLIC_API_MOCKING,
});
