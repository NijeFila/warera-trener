import type { MarketSnapshot } from "../../../api/marketHistory";

export const MAX_WATCHED_ITEMS = 4;

// advice.nextCompanyType is a display label, not always an item code: once a profile has all five
// starter companies it becomes the phrase "čelik ili beton", which has no price. knownItemCodes
// (the price map's keys) filters suggestions down to resources that can be watched.
export function suggestedWatchItems(nextCompanyType: string, companyItemCodes: string[], knownItemCodes: readonly string[]): string[] {
  const known = new Set(knownItemCodes);
  return [...new Set(["limestone", "concrete", "steel", nextCompanyType, ...companyItemCodes])]
    .filter((code): code is string => Boolean(code) && known.has(code))
    .slice(0, 6);
}

export function toggleWatchedItem(watched: string[], code: string): string[] {
  if (watched.includes(code)) {
    return watched.filter((item) => item !== code);
  }
  return [...watched, code].slice(-MAX_WATCHED_ITEMS);
}

export function marketChangePercent(history: MarketSnapshot[], code: string): number | null {
  const points = history
    .map((snapshot) => snapshot.prices[code])
    .filter((value): value is number => typeof value === "number" && value > 0);
  if (points.length < 2) return null;
  const first = points[0];
  const last = points[points.length - 1];
  return ((last - first) / first) * 100;
}

export function parsePriceTarget(value: string): number | null {
  const target = Number(value.replace(",", "."));
  return Number.isFinite(target) && target > 0 ? target : null;
}

export function setPriceTarget(targets: Record<string, number>, code: string, target: number | null): Record<string, number> {
  const next = { ...targets };
  if (target !== null) next[code] = target;
  else delete next[code];
  return next;
}

export function pricesBelowTarget(
  targets: Record<string, number>,
  prices: Record<string, number | undefined>,
  alreadyNotified: string[],
): string[] {
  return Object.entries(targets)
    .filter(([code, target]) => {
      const price = prices[code];
      return target > 0 && typeof price === "number" && price > 0 && price <= target && !alreadyNotified.includes(code);
    })
    .map(([code]) => code);
}
