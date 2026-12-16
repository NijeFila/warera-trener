import type { ManagerWageStats } from "../api/warera/types";

/** Management points at skill level 10; the wage band is quoted at this many points. */
export const MAX_MANAGEMENT_VALUE = 11;

export interface ManagerPayEstimate {
  managementValue: number;
  hourlyLow: number;
  hourlyAverage: number;
  hourlyHigh: number;
  dailyAverage: number;
}

/**
 * The public wage band is hourly pay at the full 11 Management points; a player with fewer points
 * earns that share of it, minus the country's manager tax.
 */
export function estimateManagerPay(
  managementValue: number,
  stats: ManagerWageStats | null | undefined,
  managerTaxPercent: number | null,
  maxManagementValue = MAX_MANAGEMENT_VALUE,
): ManagerPayEstimate | null {
  const range = stats?.allowedRange;
  if (!range || maxManagementValue <= 0) return null;

  const points = Math.min(maxManagementValue, Math.max(1, Math.round(managementValue)));
  const afterTax = 1 - Math.min(100, Math.max(0, managerTaxPercent ?? 0)) / 100;
  const share = (points / maxManagementValue) * afterTax;
  const hourlyAverage = range.average * share;

  return {
    managementValue: points,
    hourlyLow: range.min * share,
    hourlyAverage,
    hourlyHigh: range.max * share,
    dailyAverage: hourlyAverage * 24,
  };
}
