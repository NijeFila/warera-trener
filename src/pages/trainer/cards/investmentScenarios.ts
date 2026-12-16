import type { InvestmentPlan, TrainerAdvice } from "../../../domain/trainer/recommend";

export function investmentScenarios(advice: TrainerAdvice, limit = 3): InvestmentPlan[] {
  return [advice.nextInvestment, ...advice.alternativeInvestments]
    .filter((item): item is InvestmentPlan => item !== null)
    .slice(0, limit);
}
