import { formatSignedBalance } from "./formatUnits";
import type { TrainerAdvice } from "../../domain/trainer/recommend";
import type { PlayerProfile } from "../../api/warera/types";

export function marketStatusText(profile: PlayerProfile, marketMinLevel: number | null | undefined): string {
  if (marketMinLevel === null || marketMinLevel === undefined) return "još proveravam";
  return profile.level >= marketMinLevel ? "otključano" : `nivo ${profile.level}/${marketMinLevel}`;
}

export function bottleneckText(advice: TrainerAdvice | null): string {
  if (!advice) return "još računam";
  const bottleneck = advice.resourceFlow.find((row) => row.status === "bottleneck");
  if (!bottleneck) return "nema kritičnog manjka";
  return `${bottleneck.label} ${formatSignedBalance(bottleneck.netPerDay)}/dan`;
}
