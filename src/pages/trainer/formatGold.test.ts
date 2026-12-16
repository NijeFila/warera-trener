import { describe, expect, it } from "vitest";
import { formatGold, formatSmallGold } from "./formatGold";

describe("formatGold", () => {
  it("formats a whole number with sr-RS grouping and a G suffix", () => {
    expect(formatGold(1240)).toBe("1.240 G");
  });

  it("rounds a fractional number", () => {
    expect(formatGold(1239.6)).toBe("1.240 G");
  });

  it("renders a real zero as 0 G, not as unknown", () => {
    expect(formatGold(0)).toBe("0 G");
  });

  it("renders null as unknown, not a false zero", () => {
    expect(formatGold(null)).toBe("nepoznato");
  });
});

describe("formatSmallGold", () => {
  it("keeps two decimals on amounts under 10 G, where rounding would erase them", () => {
    expect(formatSmallGold(0.3706)).toBe("0,37 G");
    expect(formatSmallGold(3)).toBe("3 G");
  });

  it("falls back to whole gold from 10 G up and to unknown for null", () => {
    expect(formatSmallGold(87.12)).toBe("87 G");
    expect(formatSmallGold(null)).toBe("nepoznato");
  });
});
