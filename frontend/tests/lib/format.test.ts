import { describe, expect, it } from "vitest";
import { formatDate, formatMoneyFromCents, formatPercent } from "@/lib/utils/format";

// Intl uses narrow no-break spaces in fr-FR; normalise them for readable assertions.
const plain = (value: string) => value.replace(/[  ]/g, " ");

describe("formatMoneyFromCents", () => {
  it("formats integer cents as euros in French", () => {
    expect(plain(formatMoneyFromCents(150000))).toBe("1 500,00 €");
    expect(plain(formatMoneyFromCents(1500))).toBe("15,00 €");
  });

  it("rejects non-integer amounts", () => {
    expect(() => formatMoneyFromCents(15.5)).toThrow(RangeError);
  });
});

describe("formatPercent", () => {
  it("formats a 0–100 score", () => {
    expect(plain(formatPercent(78))).toBe("78 %");
  });
});

describe("formatDate", () => {
  it("formats ISO dates in French", () => {
    expect(formatDate("2026-12-06T10:00:00Z")).toBe("6 déc. 2026");
  });

  it("rejects invalid dates", () => {
    expect(() => formatDate("pas une date")).toThrow(RangeError);
  });
});
