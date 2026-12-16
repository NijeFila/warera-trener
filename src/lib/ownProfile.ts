export type OwnProfile = { userId: string; username: string };

export const OWN_PROFILE_STORAGE = "warera-trener-own-profile";
export const OWN_PROFILE_MIGRATION_MARKER = "warera-trener-own-profile-migrated";

const SNAPSHOT_KEY = /^warera-trener-workspace-(.+)-snapshots$/;

export function readOwnProfile(storage: Storage): OwnProfile | null {
  const raw = storage.getItem(OWN_PROFILE_STORAGE);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<OwnProfile>;
    if (typeof candidate.userId !== "string" || !candidate.userId) return null;
    if (typeof candidate.username !== "string") return null;
    return { userId: candidate.userId, username: candidate.username };
  } catch {
    return null;
  }
}

export function pinOwnProfile(storage: Storage, profile: OwnProfile) {
  storage.setItem(OWN_PROFILE_STORAGE, JSON.stringify(profile));
}

export function unpinOwnProfile(storage: Storage) {
  storage.removeItem(OWN_PROFILE_STORAGE);
}

function hasSnapshotHistory(storage: Storage, key: string) {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

export function migrateOwnProfile(storage: Storage): OwnProfile | null {
  if (storage.getItem(OWN_PROFILE_MIGRATION_MARKER) === "true") return null;
  storage.setItem(OWN_PROFILE_MIGRATION_MARKER, "true");

  const owners = new Set<string>();
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    const match = key ? SNAPSHOT_KEY.exec(key) : null;
    if (match && hasSnapshotHistory(storage, key!)) owners.add(match[1]);
  }

  if (owners.size !== 1) return null;

  const profile: OwnProfile = { userId: [...owners][0], username: "" };
  pinOwnProfile(storage, profile);
  return profile;
}
