import { describe, expect, it } from "vitest";
import { needsRecovery, recoveryMessage } from "./recoveryStatus";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

function profile(level: number): PlayerProfile {
  return { level } as unknown as PlayerProfile;
}

function advice(overrides: Partial<TrainerAdvice> = {}): TrainerAdvice {
  return { skillWarning: null, setupWarnings: [], ...overrides } as unknown as TrainerAdvice;
}

describe("needsRecovery", () => {
  it("flags a beginner-window account with a skill warning", () => {
    expect(needsRecovery(profile(14), advice({ skillWarning: "Van plana" }))).toBe(true);
  });

  it("flags a beginner-window account with more than one setup warning", () => {
    expect(needsRecovery(profile(14), advice({ setupWarnings: ["a", "b"] }))).toBe(true);
  });

  it("does not flag an account with only one setup warning", () => {
    expect(needsRecovery(profile(14), advice({ setupWarnings: ["a"] }))).toBe(false);
  });

  it("does not flag an account past the beginner window even with a skill warning", () => {
    expect(needsRecovery(profile(30), advice({ skillWarning: "Van plana" }))).toBe(false);
  });

  it("does not flag a healthy beginner account", () => {
    expect(needsRecovery(profile(10), advice())).toBe(false);
  });
});

describe("recoveryMessage", () => {
  it("prefers the skill warning", () => {
    expect(recoveryMessage(advice({ skillWarning: "Van plana", setupWarnings: ["a", "b"] }))).toBe("Van plana");
  });

  it("falls back to the first setup warning", () => {
    expect(recoveryMessage(advice({ setupWarnings: ["prva", "druga"] }))).toBe("prva");
  });

  it("returns null when there is nothing to report", () => {
    expect(recoveryMessage(advice())).toBeNull();
  });
});
