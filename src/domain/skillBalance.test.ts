import { describe, expect, it } from "vitest";
import type { GameConfigResponse, PlayerProfile } from "../api/warera/types";
import { selfWorkSkillBalance } from "./skillBalance";

const levels = (base: number, step: number) =>
  Object.fromEntries(Array.from({ length: 11 }, (_, level) => [String(level), { value: base + step * level }]));

const rules = {
  user: { energyCostPerAction: 10 },
  skills: { energy: { levels: levels(100, 10) }, production: { levels: levels(30, 3) } },
} as unknown as GameConfigResponse;

const profile = (energy: number, production: number) => ({ skills: { energy, production } }) as PlayerProfile;

describe("selfWorkSkillBalance", () => {
  it("finds the split that a lopsided account should reset into", () => {
    const balance = selfWorkSkillBalance(profile(0, 8), rules);

    expect(balance).toMatchObject({
      currentEnergyLevel: 0,
      currentProductionLevel: 8,
      bestEnergyLevel: 6,
      bestProductionLevel: 5,
    });
    expect(balance?.currentPpPerDay).toBeCloseTo(1296);
    expect(balance?.bestPpPerDay).toBeCloseTo(1728);
    expect(balance?.gainPercent).toBeCloseTo(33.3, 1);
  });

  it("stays quiet when the split is already close to the best", () => {
    expect(selfWorkSkillBalance(profile(4, 4), rules)).toBeNull();
    expect(selfWorkSkillBalance(profile(0, 0), rules)).toBeNull();
  });

  it("uses the threshold it is given", () => {
    expect(selfWorkSkillBalance(profile(5, 3), rules, 0)).not.toBeNull();
  });
});
