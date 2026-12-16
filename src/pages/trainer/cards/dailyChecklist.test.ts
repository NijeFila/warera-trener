import { describe, expect, it } from "vitest";
import { checklistStorageKey, localDateKey, toggleChecklistId } from "./dailyChecklist";

describe("localDateKey", () => {
  it("formats a local calendar date, zero-padded", () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("checklistStorageKey", () => {
  it("matches the shape src/lib/trainerBackup.ts already validates", () => {
    expect(checklistStorageKey("u1", new Date(2026, 7, 29))).toBe("warera-trener-workspace-u1-checklist-2026-08-29");
  });
});

describe("toggleChecklistId", () => {
  it("adds an id that is not yet completed", () => {
    expect(toggleChecklistId([], "missions")).toEqual(["missions"]);
  });

  it("removes an id that is already completed", () => {
    expect(toggleChecklistId(["missions", "bottleneck"], "missions")).toEqual(["bottleneck"]);
  });
});
