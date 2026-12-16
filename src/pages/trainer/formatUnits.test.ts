import { describe, expect, it } from "vitest";
import { formatSignedBalance, formatUnits } from "./formatUnits";

describe("formatUnits", () => {
  it("rounds to a whole number", () => {
    expect(formatUnits(231.12)).toBe("231");
    expect(formatUnits(4.9)).toBe("5");
  });
});

describe("formatSignedBalance", () => {
  it("keeps at most one decimal", () => {
    expect(formatSignedBalance(3.456)).toBe("+3.5");
    expect(formatSignedBalance(-2.34)).toBe("−2.3");
  });

  it("never renders a signed zero", () => {
    expect(formatSignedBalance(-0.001)).toBe("0");
    expect(formatSignedBalance(0)).toBe("0");
  });

  it("uses a minus sign, not a hyphen, for negative values", () => {
    expect(formatSignedBalance(-1)).toBe("−1");
  });
});
