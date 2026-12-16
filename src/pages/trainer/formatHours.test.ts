import { describe, expect, it } from "vitest";
import { formatHours } from "./formatHours";

describe("formatHours", () => {
  it("says a full bar is full instead of 0 h", () => {
    expect(formatHours(0)).toBe("puna je");
    expect(formatHours(-1)).toBe("puna je");
  });

  it("shows minutes alone under an hour", () => {
    expect(formatHours(0.5)).toBe("30 min");
  });

  it("drops zero minutes and carries 59.6 minutes into the next hour", () => {
    expect(formatHours(3)).toBe("3 h");
    expect(formatHours(8.556)).toBe("8 h 33 min");
    expect(formatHours(1.9934)).toBe("2 h");
  });
});
