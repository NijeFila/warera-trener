import { wareraGet } from "./client";
import type { ManagerWageStats } from "./types";

/**
 * Money value of one production point, from the last 7 days of raw-material trades.
 * Public, no input; employee wages and self-work are priced with it.
 */
export async function fetchPpMoneyValue(signal?: AbortSignal): Promise<number | null> {
  const value = await wareraGet<unknown>("gameStat.getPpMoneyValue", undefined, { signal });
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

interface RawManagerWageStats {
  allowedRange?: { min?: unknown; max?: unknown; average?: unknown } | null;
}

function positive(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** Public band for manager offers. Only the range is used: the top offers turn over by the minute. */
export async function fetchManagerWageStats(signal?: AbortSignal): Promise<ManagerWageStats> {
  const raw = await wareraGet<RawManagerWageStats | null>("managerOffer.getWageStats", {}, { signal });
  const min = positive(raw?.allowedRange?.min);
  const max = positive(raw?.allowedRange?.max);
  const average = positive(raw?.allowedRange?.average);
  return { allowedRange: min !== null && max !== null && average !== null ? { min, max, average } : null };
}
