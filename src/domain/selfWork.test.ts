import { describe, expect, it } from "vitest";
import { calculateSelfWork } from "./selfWork";

describe("calculateSelfWork", () => {
  it("prices a fresh account's day at full energy use", () => {
    const estimate = calculateSelfWork(
      { productionPerAction: 30, energyMax: 100, energyCurrent: 100, energyRegenPerHour: 10 },
      0.1,
    );

    expect(estimate).toMatchObject({ ppPerAction: 30, actionsPerDay: 24, ppPerDay: 720, actionsNow: 10, hoursUntilFull: 0, energyShare: 1 });
    expect(estimate?.valuePerAction).toBeCloseTo(3);
    expect(estimate?.valuePerDay).toBeCloseTo(72);
  });

  it("counts the hours until a partly used bar is full again", () => {
    const estimate = calculateSelfWork(
      { productionPerAction: 54, energyMax: 180, energyCurrent: 26, energyRegenPerHour: 18 },
      0.1019,
    );

    expect(estimate?.actionsNow).toBe(2);
    expect(estimate?.hoursUntilFull).toBeCloseTo((180 - 26) / 18);
    expect(estimate?.ppPerDay).toBeCloseTo(43.2 * 54);
  });

  it("keeps the PP figures when the money value is unknown", () => {
    const estimate = calculateSelfWork({ productionPerAction: 30, energyMax: 100, energyCurrent: 0, energyRegenPerHour: 10 }, null);

    expect(estimate).toMatchObject({ ppPerDay: 720, valuePerAction: null, valuePerDay: null, actionsNow: 0, hoursUntilFull: 10 });
  });

  it("clamps energy reported above its maximum", () => {
    const estimate = calculateSelfWork({ productionPerAction: 30, energyMax: 100, energyCurrent: 130, energyRegenPerHour: 10 }, 0.1);

    expect(estimate).toMatchObject({ actionsNow: 10, hoursUntilFull: 0, energyShare: 1 });
  });

  it("does not invent a figure without production, an energy bar or regeneration", () => {
    expect(calculateSelfWork({ productionPerAction: 0, energyMax: 100, energyCurrent: 100, energyRegenPerHour: 10 }, 0.1)).toBeNull();
    expect(calculateSelfWork({ productionPerAction: 30, energyMax: 0, energyCurrent: 0, energyRegenPerHour: 0 }, 0.1)).toBeNull();
    expect(calculateSelfWork({ productionPerAction: 30, energyMax: 100, energyCurrent: 50, energyRegenPerHour: 0 }, 0.1)).toBeNull();
  });

  it("follows the configured energy cost of one action", () => {
    const estimate = calculateSelfWork({ productionPerAction: 30, energyMax: 100, energyCurrent: 100, energyRegenPerHour: 10 }, 0.1, 20);

    expect(estimate).toMatchObject({ actionsPerDay: 12, ppPerDay: 360, actionsNow: 5 });
  });
});
