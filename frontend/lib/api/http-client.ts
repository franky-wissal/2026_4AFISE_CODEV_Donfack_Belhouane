/**
 * Single HTTP entry point for the backend REST API.
 *
 * - Base URL and timeout come from environment variables (lib/config/env.ts).
 * - The success body is decoded by an explicit per-call decoder (decoders.ts).
 * - Errors are always thrown as ApiError (errors.ts).
 * - Authorization is attached only when a token exists (token-provider.ts).
 *
 */

import { env } from "@/lib/config/env";
import type { Decoder } from "./decoders";
import { rawBody } from "./decoders";
import { ApiError, apiErrorFromResponse } from "./errors";
import type { TokenProvider } from "./token-provider";
import { tokenStore } from "./token-provider";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";
export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions<T> {
  method?: HttpMethod;
  /** Path relative to the API base URL, starting with "/" (e.g. "/rooms"). */
  path: string;
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** Defaults to rawBody<T>(), i.e. the shape written in the contract. */
  decode?: Decoder<T>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Lets the request finish after the page is closed. */
  keepalive?: boolean;
}

export interface HttpClientConfig {
  baseUrl: string;
  timeoutMs: number;
  tokenProvider: TokenProvider;
  fetchImpl?: typeof fetch;
}

export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, QueryValue>,
): string {
  if (!path.startsWith("/")) {
    throw new Error(`Le chemin d'API doit commencer par "/" : "${path}"`);
  }
  const url = `${baseUrl.replace(/\/+$/, "")}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) params.append(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (text === "") return undefined;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) return text;
  try {
    return JSON.parse(text) as unknown;
  } catch (cause) {
    throw new ApiError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "Le serveur a renvoyé un JSON invalide.",
      cause,
    });
  }
}

export function createHttpClient(config: HttpClientConfig) {
  async function request<T>(options: RequestOptions<T>): Promise<T> {
    const method = options.method ?? "GET";
    const url = buildUrl(config.baseUrl, options.path, options.query);
    const fetchImpl = config.fetchImpl ?? fetch;

    const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    const token = config.tokenProvider.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, config.timeoutMs);
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
        ...(options.keepalive ? { keepalive: true } : {}),
      });
    } catch (cause) {
      if (timedOut) {
        throw new ApiError({
          status: 0,
          code: "TIMEOUT",
          message: "Délai de réponse dépassé.",
          cause,
        });
      }
      if (options.signal?.aborted) {
        throw new ApiError({ status: 0, code: "ABORTED", message: "Requête annulée.", cause });
      }
      throw new ApiError({
        status: 0,
        code: "NETWORK_ERROR",
        message: "Serveur injoignable.",
        cause,
      });
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onExternalAbort);
    }

    const body = await readBody(response);
    if (!response.ok) throw apiErrorFromResponse(response.status, body);

    const decode = options.decode ?? rawBody<T>();
    return decode(body, response.status);
  }

  return { request };
}

export type HttpClient = ReturnType<typeof createHttpClient>;

/** Application-wide client. Consumers should go through lib/api services (M3). */
export const httpClient: HttpClient = createHttpClient({
  baseUrl: env.apiUrl,
  timeoutMs: env.apiTimeoutMs,
  tokenProvider: tokenStore,
});
