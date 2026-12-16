import { estimatedAffordabilityDays } from "../../../domain/trainer/workspace";
import type { Fact } from "./FactRows";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

export type { Fact } from "./FactRows";

function gold(value: number) {
  return `${Math.round(value).toLocaleString("sr-RS")} G`;
}

export function buildFacts(profile: PlayerProfile, advice: TrainerAdvice): Fact[] {
  const facts: Fact[] = [];
  const investment = advice.nextInvestment;

  if (advice.recommendationType === "skill" && advice.skillMove === "reset" && advice.skillBalance) {
    const balance = advice.skillBalance;
    facts.push({
      key: "skill",
      label: "Uradi",
      value: `Reset: energija ${balance.bestEnergyLevel}, proizvodnja ${balance.bestProductionLevel}`,
      consequence: `isti poeni, oko ${Math.round(balance.gainPercent)}% više samostalnog rada`,
    });
  } else if (advice.recommendationType === "skill" && advice.skillMove === "spend") {
    facts.push({
      key: "skill",
      label: "Uloži",
      value: `${profile.availableSkillPoints} poena, prvi u ${advice.nextSkillLabel}`,
      consequence: advice.nextSkillReason,
    });
  } else if (advice.recommendationType === "skill") {
    facts.push({ key: "skill", label: "Uloži", value: advice.nextSkillLabel, consequence: advice.nextSkillReason });
  } else if (advice.recommendationType === "storage") {
    facts.push({ key: "storage", label: "Uradi", value: "Proširi puno skladište", consequence: "Tako firma ponovo može da proizvodi." });
  } else if (investment?.estimatedCost !== null && investment !== null) {
    facts.push({
      key: "cost",
      label: "Košta",
      value: gold(investment.estimatedCost!),
      consequence: `imaš ${gold(profile.money)}, ostaje ti ${gold(Math.max(0, profile.money - investment.estimatedCost!))}`,
    });
  }

  if (advice.skillMove) {
    // A reset or a pile of unspent points is free and instant; the purchase being saved for is a
    // different move, so its "when" would mislead here.
    facts.push({ key: "when", label: "Kad", value: "odmah", consequence: "ne košta ništa" });
  } else if (investment) {
    const days = estimatedAffordabilityDays(investment.moneyShortfall, advice.economySummary.planningIncomePerDay);
    facts.push({
      key: "when",
      label: "Kad",
      value: investment.affordableNow ? "možeš odmah" : days ? `za oko ${days} dana` : "kada skupiš novac",
      consequence: investment.affordableNow ? "ne moraš da štediš" : "uz samostalni rad i prodaju viška",
    });
  }

  const bottleneck = advice.resourceFlow.find((row) => row.status === "bottleneck");
  if (bottleneck) {
    facts.push({
      key: "blocker",
      label: "Koči te",
      value: `${bottleneck.label}, ${bottleneck.netPerDay.toFixed(1)} dnevno`,
      consequence: "bez njega deo lanca stoji",
    });
  }

  if (advice.followUp) {
    facts.push({ key: "next", label: "Pa onda", value: advice.followUp.label, consequence: advice.followUp.reason });
  }

  return facts;
}
