import { describe, expect, it } from "vitest";
import { estimateManagerPay } from "./managerPay";

const STATS = { allowedRange: { min: 1.019, max: 3.057, average: 2.038 } };

describe("estimateManagerPay", () => {
  it("scales the 11-point band to the player's Management points, after manager tax", () => {
    const pay = estimateManagerPay(3, STATS, 3);

    expect(pay?.managementValue).toBe(3);
    expect(pay?.hourlyAverage).toBeCloseTo((2.038 / 11) * 3 * 0.97);
    expect(pay?.hourlyLow).toBeCloseTo((1.019 / 11) * 3 * 0.97);
    expect(pay?.hourlyHigh).toBeCloseTo((3.057 / 11) * 3 * 0.97);
    expect(pay?.dailyAverage).toBeCloseTo(pay!.hourlyAverage * 24);
  });

  it("treats an unknown tax as none and clamps Management to the 1-11 range", () => {
    expect(estimateManagerPay(0, STATS, null)?.managementValue).toBe(1);
    expect(estimateManagerPay(40, STATS, null)?.hourlyAverage).toBeCloseTo(2.038);
  });

  it("has no estimate without a wage band", () => {
    expect(estimateManagerPay(3, null, 3)).toBeNull();
    expect(estimateManagerPay(3, undefined, 3)).toBeNull();
    expect(estimateManagerPay(3, { allowedRange: null }, 3)).toBeNull();
  });
});
