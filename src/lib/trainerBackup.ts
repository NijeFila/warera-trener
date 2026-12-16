const MAX_BACKUP_BYTES = 1024 * 1024;
const MAX_ENTRIES = 200;
const MAX_ARRAY_ITEMS = 100;
const GOAL_IDS = new Set(["market", "first-chain", "eco-core", "eco-10", "company-space", "level", "wealth", "complete"]);

type TrainerBackup = {
  version: 1;
  exportedAt: string;
  entries: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isBoundedString(value: unknown, maxLength = 240): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isStringArray(value: unknown, maxItems = MAX_ARRAY_ITEMS) {
  return Array.isArray(value) && value.length <= maxItems && value.every((item) => isBoundedString(item));
}

function isSavedProfiles(value: unknown) {
  return Array.isArray(value) && value.length <= 8 && value.every((item) =>
    isRecord(item) && isBoundedString(item.userId, 80) && isBoundedString(item.username, 80));
}

function isSnapshots(value: unknown) {
  return Array.isArray(value) && value.length <= 90 && value.every((item) =>
    isRecord(item)
    && isBoundedString(item.capturedAt, 40)
    && isFiniteNumber(item.level)
    && isFiniteNumber(item.wealth)
    && isFiniteNumber(item.companyCount)
    && isFiniteNumber(item.automationTotal));
}

function isRecommendations(value: unknown) {
  return Array.isArray(value) && value.length <= 20 && value.every((item) =>
    isRecord(item) && isBoundedString(item.capturedAt, 40) && isBoundedString(item.headline, 240));
}

function isJournal(value: unknown) {
  return Array.isArray(value) && value.length <= 30 && value.every((item) =>
    isRecord(item) && isBoundedString(item.capturedAt, 40) && isBoundedString(item.text, 180));
}

function isReminders(value: unknown) {
  return Array.isArray(value) && value.length <= 30 && value.every((item) =>
    isRecord(item) && isBoundedString(item.id, 80) && isBoundedString(item.label, 240) && isBoundedString(item.dueAt, 40));
}

function isPriceTargets(value: unknown) {
  return isRecord(value) && Object.keys(value).length <= 40 && Object.entries(value).every(([key, price]) =>
    /^[A-Za-z0-9_-]{1,40}$/.test(key) && isFiniteNumber(price) && price > 0 && price < 1_000_000_000);
}

const WORKSPACE_PREFIX = "warera-trener-workspace-";

// Suffixes are matched from the end of the key. User ids and suffixes both contain "-", so a greedy
// user-id match would truncate "market-items" or "checklist-2026-08-30"; readTrainerLocal would then
// treat the key as unknown and delete the stored data.
const DATED_SUFFIX = /^(.+)-((?:checklist|lessons|market-alerts)-\d{4}-\d{2}-\d{2})$/;
const PLAIN_SUFFIXES = [
  "snapshots",
  "recommendations",
  "goal",
  "lessons",
  "learning-days",
  "journal",
  "reminders",
  "market-items",
  "market-targets",
  "market-intro-seen",
  "market-tab-seen",
] as const;

export function workspaceKeySuffix(key: string): string | null {
  if (!key.startsWith(WORKSPACE_PREFIX)) return null;
  const rest = key.slice(WORKSPACE_PREFIX.length);
  const dated = DATED_SUFFIX.exec(rest);
  if (dated && dated[1].length > 0) return dated[2];
  for (const suffix of [...PLAIN_SUFFIXES].sort((a, b) => b.length - a.length)) {
    if (rest.endsWith(`-${suffix}`) && rest.length > suffix.length + 1) return suffix;
  }
  return null;
}

function validationError(key: string, value: unknown): string | null {
  if (key === "warera-trener-saved-profiles") {
    return isSavedProfiles(value) ? null : "Sačuvani profili nisu ispravni.";
  }
  const suffix = workspaceKeySuffix(key);
  if (suffix === null) return `Backup sadrži nepoznat ključ: ${key}`;

  if (/^checklist-\d{4}-\d{2}-\d{2}$/.test(suffix) || /^market-alerts-\d{4}-\d{2}-\d{2}$/.test(suffix)) {
    return isStringArray(value, 40) ? null : `Neispravan spisak u ključu ${key}.`;
  }
  if (suffix === "snapshots") return isSnapshots(value) ? null : `Neispravna istorija u ključu ${key}.`;
  if (suffix === "recommendations") return isRecommendations(value) ? null : `Neispravne preporuke u ključu ${key}.`;
  if (suffix === "goal") return typeof value === "string" && GOAL_IDS.has(value) ? null : `Neispravan cilj u ključu ${key}.`;
  if (suffix === "lessons" || /^lessons-\d{4}-\d{2}-\d{2}$/.test(suffix) || suffix === "learning-days" || suffix === "market-items") {
    return isStringArray(value) ? null : `Neispravan spisak u ključu ${key}.`;
  }
  if (suffix === "journal") return isJournal(value) ? null : `Neispravne beleške u ključu ${key}.`;
  if (suffix === "reminders") return isReminders(value) ? null : `Neispravni podsetnici u ključu ${key}.`;
  if (suffix === "market-targets") return isPriceTargets(value) ? null : `Neispravne izabrane cene u ključu ${key}.`;
  if (suffix === "market-intro-seen" || suffix === "market-tab-seen") return typeof value === "boolean" ? null : `Neispravan status u ključu ${key}.`;
  return `Backup sadrži nepoznat ključ: ${key}`;
}

export function readTrainerLocal<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    const value: unknown = JSON.parse(raw);
    if (validationError(key, value)) {
      storage.removeItem(key);
      return fallback;
    }
    return value as T;
  } catch {
    storage.removeItem(key);
    return fallback;
  }
}

export function createTrainerBackup(storage: Storage, exportedAt = new Date()): TrainerBackup {
  const entries: Record<string, unknown> = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key || key === "warera-trener-api-key") continue;
    const raw = storage.getItem(key);
    if (raw === null) continue;
    try {
      const value: unknown = JSON.parse(raw);
      if (!validationError(key, value)) entries[key] = value;
    } catch {
      // Unparseable entries are left out of the backup.
    }
  }
  return { version: 1, exportedAt: exportedAt.toISOString(), entries };
}

export function parseTrainerBackup(text: string) {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error("Backup je veći od 1 MB.");
  const data: unknown = JSON.parse(text);
  if (!isRecord(data) || data.version !== 1 || !isRecord(data.entries)) throw new Error("Ovaj fajl nije kopija WarEra Trenera.");
  const entries = Object.entries(data.entries);
  if (entries.length > MAX_ENTRIES) throw new Error("Backup sadrži previše stavki.");
  for (const [key, value] of entries) {
    const error = validationError(key, value);
    if (error) throw new Error(error);
  }
  return Object.fromEntries(entries);
}
