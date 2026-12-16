import { describe, expect, it } from "vitest";
import { clearTrainerWorkspaceStorage } from "./AppErrorBoundary";

function memoryStorage(initial: Record<string, string>): Storage {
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

describe("workspace recovery", () => {
  it("clears trainer workspace values without deleting the WarEra API key", () => {
    const storage = memoryStorage({
      "warera-trener-api-key": "secret",
      "warera-trener-saved-profiles": "[null]",
      "warera-trener-workspace-user-goal": '"market"',
      unrelated: "keep",
    });
    expect(clearTrainerWorkspaceStorage(storage)).toBe(2);
    expect(storage.getItem("warera-trener-api-key")).toBe("secret");
    expect(storage.getItem("unrelated")).toBe("keep");
  });
});
