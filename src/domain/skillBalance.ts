import type { GameConfigResponse, PlayerProfile } from "../api/warera/types";
import { DEFAULT_ENERGY_COST_PER_ACTION } from "./selfWork";

const MAX_SKILL_LEVEL = 10;
/** Energy regenerates 10% of the bar per hour. */
const ENERGY_REGEN_SHARE_PER_HOUR = 0.1;

export interface SkillBalance {
  gainPercent: number;
  currentPpPerDay: number;
  bestPpPerDay: number;
  currentEnergyLevel: number;
  currentProductionLevel: number;
  bestEnergyLevel: number;
  bestProductionLevel: number;
}

/** Skill points it takes to reach a level: 1 + 2 + ... + level. */
function pointsForLevel(level: number) {
  return (level * (level + 1)) / 2;
}

function skillValue(rules: GameConfigResponse, code: "energy" | "production", level: number) {
  const fallback = code === "energy" ? 100 + 10 * level : 30 + 3 * level;
  return rules.skills[code]?.levels[String(level)]?.value ?? fallback;
}

function selfWorkPpPerDay(rules: GameConfigResponse, energyLevel: number, productionLevel: number) {
  const cost = rules.user?.energyCostPerAction ?? DEFAULT_ENERGY_COST_PER_ACTION;
  const actionsPerDay = (skillValue(rules, "energy", energyLevel) * ENERGY_REGEN_SHARE_PER_HOUR * 24) / cost;
  return actionsPerDay * skillValue(rules, "production", productionLevel);
}

/**
 * Self-work output is energy × production, so the same points can be worth far more split across
 * the two skills than piled into one. Compares the player's split with the best split of the points
 * already in them; null unless the gain is worth a reset. Ties go to more energy, which also pays
 * for recruiting and training.
 */
export function selfWorkSkillBalance(
  profile: Pick<PlayerProfile, "skills">,
  rules: GameConfigResponse,
  minGainPercent = 15,
): SkillBalance | null {
  const energy = profile.skills.energy;
  const production = profile.skills.production;
  const budget = pointsForLevel(energy) + pointsForLevel(production);
  const currentPpPerDay = selfWorkPpPerDay(rules, energy, production);

  let best = { energy, production, pp: currentPpPerDay };
  for (let e = 0; e <= MAX_SKILL_LEVEL; e += 1) {
    for (let p = 0; p <= MAX_SKILL_LEVEL; p += 1) {
      if (pointsForLevel(e) + pointsForLevel(p) > budget) continue;
      const pp = selfWorkPpPerDay(rules, e, p);
      if (pp > best.pp + 1e-9 || (Math.abs(pp - best.pp) <= 1e-9 && e > best.energy)) best = { energy: e, production: p, pp };
    }
  }

  const gainPercent = currentPpPerDay > 0 ? (best.pp / currentPpPerDay - 1) * 100 : 0;
  if (gainPercent <= 0 || gainPercent < minGainPercent) return null;

  return {
    gainPercent,
    currentPpPerDay,
    bestPpPerDay: best.pp,
    currentEnergyLevel: energy,
    currentProductionLevel: production,
    bestEnergyLevel: best.energy,
    bestProductionLevel: best.production,
  };
}
