import { beforeEach, describe, expect, it, vi } from "vitest";

const { wareraGet } = vi.hoisted(() => ({ wareraGet: vi.fn() }));
vi.mock("./client", () => ({ wareraGet }));

import { fetchManagerWageStats, fetchPpMoneyValue } from "./economy";

describe("public economy figures", () => {
  beforeEach(() => wareraGet.mockReset());

  it("reads the production point money value without an input", async () => {
    wareraGet.mockResolvedValue(0.1019);
    await expect(fetchPpMoneyValue()).resolves.toBe(0.1019);
    expect(wareraGet).toHaveBeenCalledWith("gameStat.getPpMoneyValue", undefined, { signal: undefined });
  });

  it("treats a missing or non-positive PP value as unknown", async () => {
    wareraGet.mockResolvedValue(null);
    await expect(fetchPpMoneyValue()).resolves.toBeNull();
    wareraGet.mockResolvedValue(0);
    await expect(fetchPpMoneyValue()).resolves.toBeNull();
  });

  it("keeps only a complete manager wage band", async () => {
    wareraGet.mockResolvedValue({ allowedRange: { min: 1.019, max: 3.057, average: 2.038, source: "bootstrap" }, topOffer: 2.75 });
    await expect(fetchManagerWageStats()).resolves.toEqual({ allowedRange: { min: 1.019, max: 3.057, average: 2.038 } });

    wareraGet.mockResolvedValue({ allowedRange: { min: 1.019 } });
    await expect(fetchManagerWageStats()).resolves.toEqual({ allowedRange: null });
  });
});
