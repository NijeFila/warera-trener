import type { FeatureUnlock, GameConfigResponse } from "../api/warera/types";

// Unlock levels in WarEra v0.28.6, used only when the live config lacks a value.
const FALLBACK_UNLOCK_LEVELS: Record<FeatureUnlock, number> = {
  market: 5,
  managerJob: 10,
  mu: 5,
  party: 15,
  produceAll: 7,
  craft: 7,
  openAllCases: 7,
  bulkDismantle: 7,
  workforceChart: 15,
  fightSkills: 10,
};

/** The player level a game menu opens at, read from the live config. */
export function unlockLevel(rules: GameConfigResponse | undefined, feature: FeatureUnlock): number {
  const configured = rules?.user.featureUnlockLevels?.[feature];
  if (typeof configured === "number") return configured;
  if (feature === "market" && typeof rules?.user.marketMinLevel === "number") return rules.user.marketMinLevel;
  return FALLBACK_UNLOCK_LEVELS[feature];
}
