const STORAGE_PREFIX = "warera-trener-section-";

// The key is the section id alone, shared across profiles, so collapsing a section once keeps it
// collapsed everywhere. Unavailable storage falls back to open.
export function collapsibleSectionKey(sectionId: string): string {
  return `${STORAGE_PREFIX}${sectionId}`;
}

export function readSectionOpen(storage: Storage, sectionId: string): boolean {
  try {
    const raw = storage.getItem(collapsibleSectionKey(sectionId));
    if (raw === null) return true;
    return raw === "1";
  } catch {
    return true;
  }
}

export function writeSectionOpen(storage: Storage, sectionId: string, open: boolean): void {
  try {
    storage.setItem(collapsibleSectionKey(sectionId), open ? "1" : "0");
  } catch {
    // A blocked write only costs the next visit its remembered state; not worth surfacing.
  }
}
