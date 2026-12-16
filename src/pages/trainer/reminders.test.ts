import { describe, expect, it } from "vitest";
import { remindersStorageKey, upsertReminder } from "./reminders";
import type { Reminder } from "./reminders";

describe("remindersStorageKey", () => {
  it("matches the per-profile key shape the drawer reads", () => {
    expect(remindersStorageKey("user-1")).toBe("warera-trener-workspace-user-1-reminders");
  });
});

describe("upsertReminder", () => {
  it("appends a new reminder", () => {
    const existing: Reminder[] = [{ id: "energy-check", label: "Proveri energiju", dueAt: "2026-01-01T00:00:00.000Z" }];
    const next = upsertReminder(existing, { id: "deposit", label: "Nalazište ističe", dueAt: "2026-01-02T00:00:00.000Z" });
    expect(next).toHaveLength(2);
    expect(next.map((item) => item.id)).toEqual(["energy-check", "deposit"]);
  });

  it("replaces an existing reminder with the same id instead of duplicating it", () => {
    const existing: Reminder[] = [{ id: "deposit", label: "stara poruka", dueAt: "2026-01-01T00:00:00.000Z" }];
    const next = upsertReminder(existing, { id: "deposit", label: "nova poruka", dueAt: "2026-01-05T00:00:00.000Z" });
    expect(next).toEqual([{ id: "deposit", label: "nova poruka", dueAt: "2026-01-05T00:00:00.000Z" }]);
  });
});
