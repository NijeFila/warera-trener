import { describe, expect, it } from "vitest";
import { collapsibleSectionKey, readSectionOpen, writeSectionOpen } from "./collapsibleSectionStorage";

function fakeStorage(overrides: Partial<Storage> = {}): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
    ...overrides,
  } as Storage;
}

describe("collapsibleSectionKey", () => {
  it("namespaces a section id under the shared prefix", () => {
    expect(collapsibleSectionKey("company-ranking")).toBe("warera-trener-section-company-ranking");
  });
});

describe("readSectionOpen", () => {
  it("defaults to open when nothing is stored", () => {
    expect(readSectionOpen(fakeStorage(), "company-ranking")).toBe(true);
  });

  it("reads back a stored closed choice", () => {
    const storage = fakeStorage();
    storage.setItem(collapsibleSectionKey("company-ranking"), "0");
    expect(readSectionOpen(storage, "company-ranking")).toBe(false);
  });

  it("reads back a stored open choice", () => {
    const storage = fakeStorage();
    storage.setItem(collapsibleSectionKey("company-ranking"), "1");
    expect(readSectionOpen(storage, "company-ranking")).toBe(true);
  });

  it("is scoped per section, not per profile: the same section id is shared everywhere", () => {
    const storage = fakeStorage();
    writeSectionOpen(storage, "company-ranking", false);
    expect(readSectionOpen(storage, "company-ranking")).toBe(false);
    expect(readSectionOpen(storage, "resource-table")).toBe(true);
  });

  it("never throws when storage access itself throws, and falls back to open", () => {
    const storage = fakeStorage({
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(() => readSectionOpen(storage, "company-ranking")).not.toThrow();
    expect(readSectionOpen(storage, "company-ranking")).toBe(true);
  });
});

describe("writeSectionOpen", () => {
  it("round-trips through readSectionOpen", () => {
    const storage = fakeStorage();
    writeSectionOpen(storage, "achievements", false);
    expect(readSectionOpen(storage, "achievements")).toBe(false);
    writeSectionOpen(storage, "achievements", true);
    expect(readSectionOpen(storage, "achievements")).toBe(true);
  });

  it("never throws when storage access itself throws", () => {
    const storage = fakeStorage({
      setItem: () => {
        throw new Error("quota exceeded");
      },
    });
    expect(() => writeSectionOpen(storage, "achievements", true)).not.toThrow();
  });
});
