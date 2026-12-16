import { describe, expect, it } from "vitest";
import { shouldCaptureDailySnapshot } from "./useDailyProgressSnapshots";
import type { PlayerProfile } from "../../api/warera/types";

const profile = { userId: "u1", username: "Fila" } as PlayerProfile;

describe("shouldCaptureDailySnapshot", () => {
  it("captures only for the owner, on Napredak, with a loaded profile", () => {
    expect(shouldCaptureDailySnapshot("napredak", "owner", profile)).toBe(true);
  });

  it("never captures for a scouted profile, even on Napredak", () => {
    expect(shouldCaptureDailySnapshot("napredak", "scouting", profile)).toBe(false);
  });

  it("never captures outside Napredak, even for the owner", () => {
    expect(shouldCaptureDailySnapshot("sada", "owner", profile)).toBe(false);
    expect(shouldCaptureDailySnapshot("ekonomija", "owner", profile)).toBe(false);
  });

  it("never captures before the profile has loaded", () => {
    expect(shouldCaptureDailySnapshot("napredak", "owner", null)).toBe(false);
    expect(shouldCaptureDailySnapshot("napredak", "owner", undefined)).toBe(false);
  });
});
