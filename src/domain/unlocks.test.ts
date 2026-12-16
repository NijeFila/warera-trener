import { describe, expect, it } from "vitest";
import type { GameConfigResponse } from "../api/warera/types";
import { unlockLevel } from "./unlocks";

describe("unlockLevel", () => {
  it("reads the configured unlock level", () => {
    const rules = { user: { marketMinLevel: 5, featureUnlockLevels: { managerJob: 12 } } } as unknown as GameConfigResponse;
    expect(unlockLevel(rules, "managerJob")).toBe(12);
  });

  it("falls back to marketMinLevel for the market, then to the built-in defaults", () => {
    const rules = { user: { marketMinLevel: 6 } } as unknown as GameConfigResponse;
    expect(unlockLevel(rules, "market")).toBe(6);
    expect(unlockLevel(rules, "fightSkills")).toBe(10);
    expect(unlockLevel(undefined, "market")).toBe(5);
  });
});
