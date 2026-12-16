export interface WorkCapacityInput {
  productionPerAction: number;
  energyMax: number;
  energyCurrent: number;
  energyRegenPerHour: number;
}

export interface SelfWorkEstimate {
  /** PP one self-work action puts into the company: the Production skill value. */
  ppPerAction: number;
  /** Actions a day of regeneration pays for. */
  actionsPerDay: number;
  ppPerDay: number;
  valuePerAction: number | null;
  valuePerDay: number | null;
  /** Actions the energy in the bar right now pays for. */
  actionsNow: number;
  hoursUntilFull: number;
  /** Current energy as a share of the bar (0-1). */
  energyShare: number;
}

export const DEFAULT_ENERGY_COST_PER_ACTION = 10;

/**
 * Each action spends `energyCostPerAction` energy and puts the Production value in PP into one of
 * your companies. Regeneration caps a day's work, so the daily figure assumes the bar is spent
 * before it fills (ten hours from empty).
 */
export function calculateSelfWork(
  capacity: WorkCapacityInput,
  ppMoneyValue: number | null,
  energyCostPerAction = DEFAULT_ENERGY_COST_PER_ACTION,
): SelfWorkEstimate | null {
  const ppPerAction = Math.max(0, capacity.productionPerAction);
  const energyMax = Math.max(0, capacity.energyMax);
  const regen = Math.max(0, capacity.energyRegenPerHour);
  if (ppPerAction <= 0 || energyMax <= 0 || regen <= 0 || energyCostPerAction <= 0) return null;

  const current = Math.min(energyMax, Math.max(0, capacity.energyCurrent));
  const actionsPerDay = (regen * 24) / energyCostPerAction;
  const ppPerDay = actionsPerDay * ppPerAction;
  const value = ppMoneyValue !== null && ppMoneyValue > 0 ? ppMoneyValue : null;

  return {
    ppPerAction,
    actionsPerDay,
    ppPerDay,
    valuePerAction: value === null ? null : ppPerAction * value,
    valuePerDay: value === null ? null : ppPerDay * value,
    actionsNow: Math.floor(current / energyCostPerAction),
    hoursUntilFull: (energyMax - current) / regen,
    energyShare: current / energyMax,
  };
}
