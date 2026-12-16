import { describe, expect, it } from "vitest";
import { buildPinnedProfile, deriveTrainerMode } from "./useOwnProfileMode";
import type { PlayerProfile } from "../../api/warera/types";
import type { OwnProfile } from "../../lib/ownProfile";

function profile(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return { userId: "u1", username: "Fila", ...overrides } as PlayerProfile;
}

describe("deriveTrainerMode", () => {
  it("is scouting when there is no pinned profile", () => {
    expect(deriveTrainerMode(profile(), null)).toBe("scouting");
  });

  it("is scouting when the pinned profile is someone else", () => {
    const own: OwnProfile = { userId: "someone-else", username: "Drugi" };
    expect(deriveTrainerMode(profile({ userId: "u1" }), own)).toBe("scouting");
  });

  it("is owner when the pinned profile matches the loaded profile's userId", () => {
    const own: OwnProfile = { userId: "u1", username: "Fila" };
    expect(deriveTrainerMode(profile({ userId: "u1" }), own)).toBe("owner");
  });

  it("is scouting while the profile has not loaded yet", () => {
    const own: OwnProfile = { userId: "u1", username: "Fila" };
    expect(deriveTrainerMode(null, own)).toBe("scouting");
    expect(deriveTrainerMode(undefined, own)).toBe("scouting");
  });
});

describe("buildPinnedProfile", () => {
  it("returns null when there is no profile to pin yet", () => {
    expect(buildPinnedProfile(null)).toBeNull();
    expect(buildPinnedProfile(undefined)).toBeNull();
  });

  it("carries the userId and username of the loaded profile", () => {
    expect(buildPinnedProfile(profile({ userId: "u9", username: "Neko" }))).toEqual({ userId: "u9", username: "Neko" });
  });
});
