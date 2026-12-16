import { describe, expect, it } from "vitest";
import { availableViews, resolveView, TRAINER_VIEW_LABELS } from "./views";
import type { PlayerProfile } from "../../api/warera/types";

function profileAtLevel(level: number) {
  return { level } as PlayerProfile;
}

describe("available views", () => {
  it("gives every reader all four views once the profile has unlocked the market", () => {
    expect(availableViews(profileAtLevel(20), 7)).toEqual(["sada", "ekonomija", "market", "napredak"]);
  });

  it("gives every reader Napredak below the market level, but not Market itself", () => {
    expect(availableViews(profileAtLevel(4), 7)).toEqual(["sada", "ekonomija", "napredak"]);
  });

  it("adds market once the profile's own level clears the gate, regardless of who is looking", () => {
    expect(availableViews(profileAtLevel(7), 7)).toEqual(["sada", "ekonomija", "market", "napredak"]);
  });

  it("labels every view in Serbian", () => {
    expect(TRAINER_VIEW_LABELS).toEqual({
      sada: "Sada",
      ekonomija: "Ekonomija",
      market: "Market",
      napredak: "Napredak",
    });
  });
});

describe("view resolution", () => {
  const available: ReturnType<typeof availableViews> = ["sada", "ekonomija"];

  it("keeps a requested view that is available", () => {
    expect(resolveView("ekonomija", available)).toBe("ekonomija");
  });

  it("falls back to sada for a missing, unknown, or unavailable view", () => {
    expect(resolveView(null, available)).toBe("sada");
    expect(resolveView("nepostojece", available)).toBe("sada");
    expect(resolveView("napredak", available)).toBe("sada");
  });

  it("falls back to the first available view when sada is somehow absent", () => {
    expect(resolveView(null, ["ekonomija"])).toBe("ekonomija");
  });
});
