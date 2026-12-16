import { describe, expect, it } from "vitest";
import { resolveTrainerPanelState } from "./panelState";

describe("resolveTrainerPanelState", () => {
  it("shows loading first, even when a support query has already errored", () => {
    expect(resolveTrainerPanelState({ loading: true, hasError: true, profileMissing: false })).toBe("loading");
  });

  it("shows loading first, even when the profile already resolved to missing", () => {
    expect(resolveTrainerPanelState({ loading: true, hasError: false, profileMissing: true })).toBe("loading");
  });

  it("shows error once loading is done and any query errored", () => {
    expect(resolveTrainerPanelState({ loading: false, hasError: true, profileMissing: false })).toBe("error");
  });

  it("prefers error over a missing profile", () => {
    expect(resolveTrainerPanelState({ loading: false, hasError: true, profileMissing: true })).toBe("error");
  });

  it("shows not-found once loading and errors are both clear and the profile is null", () => {
    expect(resolveTrainerPanelState({ loading: false, hasError: false, profileMissing: true })).toBe("not-found");
  });

  it("shows the view once everything has settled cleanly", () => {
    expect(resolveTrainerPanelState({ loading: false, hasError: false, profileMissing: false })).toBe("view");
  });
});
