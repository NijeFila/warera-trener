import { describe, expect, it } from "vitest";
import {
  migrateOwnProfile,
  OWN_PROFILE_MIGRATION_MARKER,
  OWN_PROFILE_STORAGE,
  pinOwnProfile,
  readOwnProfile,
  unpinOwnProfile,
} from "./ownProfile";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => { data.delete(key); },
    setItem: (key, value) => { data.set(key, value); },
  };
}

describe("own profile pin", () => {
  it("round-trips a pinned profile", () => {
    const storage = memoryStorage();
    pinOwnProfile(storage, { userId: "u1", username: "Fila" });
    expect(readOwnProfile(storage)).toEqual({ userId: "u1", username: "Fila" });
  });

  it("returns null for absent, malformed, or incomplete values", () => {
    expect(readOwnProfile(memoryStorage())).toBeNull();
    expect(readOwnProfile(memoryStorage({ [OWN_PROFILE_STORAGE]: "{oops" }))).toBeNull();
    expect(readOwnProfile(memoryStorage({ [OWN_PROFILE_STORAGE]: '{"userId":"u1"}' }))).toBeNull();
    expect(readOwnProfile(memoryStorage({ [OWN_PROFILE_STORAGE]: '"u1"' }))).toBeNull();
  });

  it("unpins", () => {
    const storage = memoryStorage({ [OWN_PROFILE_STORAGE]: '{"userId":"u1","username":"Fila"}' });
    unpinOwnProfile(storage);
    expect(readOwnProfile(storage)).toBeNull();
  });
});

describe("own profile migration", () => {
  it("pins the only profile that has workspace history", () => {
    const storage = memoryStorage({
      "warera-trener-workspace-u1-snapshots": '[{"capturedAt":"2026-08-01","level":9}]',
      "warera-trener-workspace-u1-goal": '"market"',
    });
    expect(migrateOwnProfile(storage)).toEqual({ userId: "u1", username: "" });
    expect(readOwnProfile(storage)).toEqual({ userId: "u1", username: "" });
    expect(storage.getItem(OWN_PROFILE_MIGRATION_MARKER)).toBe("true");
  });

  it("pins nothing when several profiles have history", () => {
    const storage = memoryStorage({
      "warera-trener-workspace-u1-snapshots": '[{"capturedAt":"2026-08-01"}]',
      "warera-trener-workspace-u2-snapshots": '[{"capturedAt":"2026-08-02"}]',
    });
    expect(migrateOwnProfile(storage)).toBeNull();
    expect(readOwnProfile(storage)).toBeNull();
    expect(storage.getItem(OWN_PROFILE_MIGRATION_MARKER)).toBe("true");
  });

  it("ignores empty snapshot arrays", () => {
    const storage = memoryStorage({ "warera-trener-workspace-u1-snapshots": "[]" });
    expect(migrateOwnProfile(storage)).toBeNull();
  });

  it("never deletes workspace data", () => {
    const storage = memoryStorage({
      "warera-trener-workspace-u1-snapshots": '[{"capturedAt":"2026-08-01"}]',
      "warera-trener-workspace-u1-journal": '[{"text":"cuvam za drugu firmu"}]',
    });
    migrateOwnProfile(storage);
    expect(storage.getItem("warera-trener-workspace-u1-journal")).toBe('[{"text":"cuvam za drugu firmu"}]');
  });

  it("runs only once", () => {
    const storage = memoryStorage({
      "warera-trener-workspace-u1-snapshots": '[{"capturedAt":"2026-08-01"}]',
    });
    migrateOwnProfile(storage);
    unpinOwnProfile(storage);
    expect(migrateOwnProfile(storage)).toBeNull();
    expect(readOwnProfile(storage)).toBeNull();
  });
});
