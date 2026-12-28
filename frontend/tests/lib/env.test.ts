import { describe, expect, it } from "vitest";
import {
  DEFAULT_API_TIMEOUT_MS,
  DEFAULT_API_URL,
  EnvConfigError,
  parsePublicEnv,
} from "@/lib/config/env";

describe("parsePublicEnv", () => {
  it("uses documented defaults when nothing is configured", () => {
    expect(parsePublicEnv({})).toEqual({
      apiUrl: DEFAULT_API_URL,
      apiUrlConfigured: false,
      apiTimeoutMs: DEFAULT_API_TIMEOUT_MS,
      apiMocking: "disabled",
      wsUrl: "http://localhost:3001",
    });
  });

  it("uses the origin of the API for real-time, or the one of NEXT_PUBLIC_WS_URL", () => {
    expect(parsePublicEnv({ NEXT_PUBLIC_WS_URL: "  " }).wsUrl).toBe("http://localhost:3001");
    expect(parsePublicEnv({ NEXT_PUBLIC_WS_URL: " wss://rt.example.test:8443/x " }).wsUrl).toBe(
      "wss://rt.example.test:8443",
    );
    expect(() => parsePublicEnv({ NEXT_PUBLIC_WS_URL: "pas-une-url" })).toThrow(EnvConfigError);
    expect(() => parsePublicEnv({ NEXT_PUBLIC_WS_URL: "ftp://example.test" })).toThrow(
      EnvConfigError,
    );
  });

  it("normalises a configured API URL by removing trailing slashes", () => {
    const env = parsePublicEnv({ NEXT_PUBLIC_API_URL: " https://api.example.test/api/ " });
    expect(env.apiUrl).toBe("https://api.example.test/api");
    expect(env.apiUrlConfigured).toBe(true);
  });

  it("rejects an invalid or non-http URL", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_API_URL: "pas-une-url" })).toThrow(EnvConfigError);
    expect(() => parsePublicEnv({ NEXT_PUBLIC_API_URL: "ftp://example.test" })).toThrow(
      EnvConfigError,
    );
  });

  it("parses the timeout and rejects invalid values", () => {
    expect(parsePublicEnv({ NEXT_PUBLIC_API_TIMEOUT_MS: "2500" }).apiTimeoutMs).toBe(2500);
    expect(() => parsePublicEnv({ NEXT_PUBLIC_API_TIMEOUT_MS: "-1" })).toThrow(EnvConfigError);
    expect(() => parsePublicEnv({ NEXT_PUBLIC_API_TIMEOUT_MS: "abc" })).toThrow(EnvConfigError);
  });

  it("enables mocking only for the exact value 'enabled'", () => {
    expect(parsePublicEnv({ NEXT_PUBLIC_API_MOCKING: "enabled" }).apiMocking).toBe("enabled");
    expect(parsePublicEnv({ NEXT_PUBLIC_API_MOCKING: "true" }).apiMocking).toBe("disabled");
  });
});
