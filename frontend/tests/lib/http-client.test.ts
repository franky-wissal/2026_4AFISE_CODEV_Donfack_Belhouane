import { describe, expect, it, vi } from "vitest";
import { noContent, wrappedBody } from "@/lib/api/decoders";
import { ApiError } from "@/lib/api/errors";
import { buildUrl, createHttpClient } from "@/lib/api/http-client";
import type { TokenProvider } from "@/lib/api/token-provider";

const BASE = "http://backend.test/api";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function setup(response: Response | Error, token: string | null = null) {
  const fetchImpl = vi.fn((..._args: unknown[]) =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  const tokenProvider: TokenProvider = { getToken: () => token };
  const client = createHttpClient({
    baseUrl: BASE,
    timeoutMs: 1000,
    tokenProvider,
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { client, fetchImpl };
}

describe("buildUrl", () => {
  it("joins base and path and skips empty query values", () => {
    expect(buildUrl(`${BASE}/`, "/rooms", { hotelId: "h1", status: undefined, floor: 2 })).toBe(
      `${BASE}/rooms?hotelId=h1&floor=2`,
    );
  });

  it("requires a leading slash", () => {
    expect(() => buildUrl(BASE, "rooms")).toThrow();
  });
});

describe("createHttpClient", () => {
  it("returns the raw body by default (contract as written)", async () => {
    const { client, fetchImpl } = setup(jsonResponse(200, [{ id: "r1" }]));
    await expect(client.request<{ id: string }[]>({ path: "/rooms" })).resolves.toEqual([
      { id: "r1" },
    ]);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/rooms`);
    expect(init?.method).toBe("GET");
  });

  it("unwraps ApiResponse only when the wrapped decoder is requested", async () => {
    const { client } = setup(
      jsonResponse(200, { data: { score: 10 }, timestamp: "t", requestId: "r" }),
    );
    await expect(
      client.request({ path: "/scoring", decode: wrappedBody<{ score: number }>() }),
    ).resolves.toEqual({
      score: 10,
    });
  });

  it("reports INVALID_RESPONSE when a wrapped body has no data field", async () => {
    const { client } = setup(jsonResponse(200, [1, 2]));
    await expect(client.request({ path: "/rooms", decode: wrappedBody() })).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("handles 204 No Content", async () => {
    const { client } = setup(new Response(null, { status: 204 }));
    await expect(
      client.request({ method: "DELETE", path: "/rooms/r1", decode: noContent() }),
    ).resolves.toBeUndefined();
  });

  it("sends JSON bodies and the bearer token only when one exists", async () => {
    const withToken = setup(jsonResponse(201, { id: "g1" }), "jeton-test");
    await withToken.client.request({ method: "POST", path: "/guests", body: { name: "A" } });
    const init = withToken.fetchImpl.mock.calls[0]![1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer jeton-test");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ name: "A" }));

    const withoutToken = setup(jsonResponse(200, []));
    await withoutToken.client.request({ path: "/guests" });
    const headers2 = (withoutToken.fetchImpl.mock.calls[0]![1] as RequestInit).headers as Record<string, string>;
    expect(headers2.Authorization).toBeUndefined();
  });

  it("maps the documented error envelope to ApiError", async () => {
    const { client } = setup(
      jsonResponse(409, {
        error: { code: "CONFLICT", message: "Transition invalide", details: { status: "DIRTY" } },
        timestamp: "2026-12-06T10:00:00Z",
        requestId: "req-1",
      }),
    );
    const error = await client.request({ path: "/rooms/r1" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: "CONFLICT",
      message: "Transition invalide",
      details: { status: "DIRTY" },
      requestId: "req-1",
    });
  });

  it("falls back to a status-based code for non-JSON errors", async () => {
    const { client } = setup(
      new Response("<html>Bad gateway</html>", {
        status: 502,
        headers: { "content-type": "text/html" },
      }),
    );
    await expect(client.request({ path: "/hotels" })).rejects.toMatchObject({
      status: 502,
      code: "INTERNAL_ERROR",
    });
  });

  it("reports NETWORK_ERROR when the server is unreachable", async () => {
    const { client } = setup(new TypeError("fetch failed"));
    await expect(client.request({ path: "/hotels" })).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("reports TIMEOUT when the request exceeds the configured delay", async () => {
    vi.useFakeTimers();
    try {
      const fetchImpl = vi.fn((...args: unknown[]) => {
        const init = args[1] as RequestInit | undefined;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        });
      });
      const client = createHttpClient({
        baseUrl: BASE,
        timeoutMs: 50,
        tokenProvider: { getToken: () => null },
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });
      const pending = client.request({ path: "/hotels" }).catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(60);
      await expect(pending).resolves.toMatchObject({ code: "TIMEOUT" });
    } finally {
      vi.useRealTimers();
    }
  });
});
