import { describe, expect, it } from "vitest";
import { createTrainerBackup, parseTrainerBackup, readTrainerLocal, workspaceKeySuffix } from "./trainerBackup";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe("trainer backups", () => {
  it("rejects malformed saved profiles and unknown keys before returning any entries", () => {
    const payload = JSON.stringify({
      version: 1,
      entries: {
        "warera-trener-workspace-u1-goal": "market",
        "warera-trener-saved-profiles": [null],
      },
    });
    expect(() => parseTrainerBackup(payload)).toThrow("Sačuvani profili");
    expect(() => parseTrainerBackup(JSON.stringify({ version: 1, entries: { "warera-trener-api-key": "secret" } }))).toThrow("nepoznat ključ");
  });

  it("sanitizes directly corrupted local storage instead of returning an unsafe cast", () => {
    const storage = new MemoryStorage();
    storage.setItem("warera-trener-saved-profiles", "[null]");

    expect(readTrainerLocal(storage, "warera-trener-saved-profiles", [])).toEqual([]);
    expect(storage.getItem("warera-trener-saved-profiles")).toBeNull();
  });

  it("exports only validated workspace data and never the WarEra API key", () => {
    const storage = new MemoryStorage();
    storage.setItem("warera-trener-api-key", "private-token");
    storage.setItem("warera-trener-saved-profiles", JSON.stringify([{ userId: "u1", username: "Fila" }]));
    storage.setItem("unrelated", JSON.stringify({ value: true }));

    const backup = createTrainerBackup(storage, new Date("2026-08-11T12:00:00.000Z"));

    expect(backup).toEqual({
      version: 1,
      exportedAt: "2026-08-11T12:00:00.000Z",
      entries: { "warera-trener-saved-profiles": [{ userId: "u1", username: "Fila" }] },
    });
  });
});

describe("workspace key suffix parsing", () => {
  const uid = "696f63df2b85f46da385ad36";

  it("reads every multi-part suffix", () => {
    const cases: Array<[string, string]> = [
      ["snapshots", "snapshots"],
      ["goal", "goal"],
      ["journal", "journal"],
      ["reminders", "reminders"],
      ["lessons", "lessons"],
      ["learning-days", "learning-days"],
      ["market-items", "market-items"],
      ["market-targets", "market-targets"],
      ["market-intro-seen", "market-intro-seen"],
      ["market-tab-seen", "market-tab-seen"],
      ["checklist-2026-08-30", "checklist-2026-08-30"],
      ["lessons-2026-08-30", "lessons-2026-08-30"],
      ["market-alerts-2026-08-30", "market-alerts-2026-08-30"],
    ];
    for (const [suffix, expected] of cases) {
      expect(workspaceKeySuffix(`warera-trener-workspace-${uid}-${suffix}`)).toBe(expected);
    }
  });

  it("still copes with a user id that itself contains a dash", () => {
    expect(workspaceKeySuffix("warera-trener-workspace-ab-cd-market-items")).toBe("market-items");
  });

  it("rejects keys that are not workspace keys or have no user id", () => {
    expect(workspaceKeySuffix("warera-trener-api-key")).toBeNull();
    expect(workspaceKeySuffix("warera-trener-workspace-market-items")).toBeNull();
    expect(workspaceKeySuffix(`warera-trener-workspace-${uid}-nonsense`)).toBeNull();
  });

  it("keeps a stored watchlist across a read instead of deleting it", () => {
    const key = `warera-trener-workspace-${uid}-market-items`;
    const storage = new MemoryStorage();
    storage.setItem(key, JSON.stringify(["limestone", "concrete", "steel", "iron"]));
    expect(readTrainerLocal(storage, key, [])).toEqual(["limestone", "concrete", "steel", "iron"]);
    expect(storage.getItem(key)).not.toBeNull();
  });
});
