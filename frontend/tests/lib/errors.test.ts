import { describe, expect, it } from "vitest";
import { ApiError, apiErrorFromResponse, codeFromStatus, getUserMessage } from "@/lib/api/errors";

describe("codeFromStatus", () => {
  it.each([
    [400, "VALIDATION_ERROR"],
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
    [409, "CONFLICT"],
    [422, "VALIDATION_ERROR"],
    [500, "INTERNAL_ERROR"],
  ])("maps %i to %s", (status, code) => {
    expect(codeFromStatus(status)).toBe(code);
  });
});

describe("apiErrorFromResponse", () => {
  it("keeps 401/403 distinguishable when the backend reports VALIDATION_ERROR (INT-09)", () => {
    const error = apiErrorFromResponse(401, { error: { code: "VALIDATION_ERROR", message: "x" } });
    expect(error.code).toBe("UNAUTHORIZED");
  });

  it("preserves unknown codes reported by the backend", () => {
    expect(apiErrorFromResponse(400, { error: { code: "CUSTOM", message: "x" } }).code).toBe(
      "CUSTOM",
    );
  });

  it("ignores non-string detail values", () => {
    const error = apiErrorFromResponse(400, {
      error: { code: "VALIDATION_ERROR", message: "x", details: { a: "b", n: 1 } },
    });
    expect(error.details).toEqual({ a: "b" });
  });
});

describe("getUserMessage", () => {
  it("returns a French message for known codes", () => {
    const error = new ApiError({ status: 409, code: "CONFLICT", message: "raw" });
    expect(getUserMessage(error)).toBe(
      "Cette action n'est pas possible dans l'état actuel de l'hôtel.",
    );
  });

  it("returns a generic message for non-API errors", () => {
    expect(getUserMessage(new Error("boom"))).toBe("Une erreur inattendue est survenue.");
  });
});
