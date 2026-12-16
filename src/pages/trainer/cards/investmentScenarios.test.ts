import { describe, expect, it } from "vitest";
import { investmentScenarios } from "./investmentScenarios";
import type { InvestmentPlan, TrainerAdvice } from "../../../domain/trainer/recommend";

function plan(label: string): InvestmentPlan {
  return { label } as unknown as InvestmentPlan;
}

describe("investmentScenarios", () => {
  it("leads with the recommended move followed by the alternatives", () => {
    const advice = { nextInvestment: plan("A"), alternativeInvestments: [plan("B"), plan("C")] } as unknown as TrainerAdvice;
    expect(investmentScenarios(advice).map((item) => item.label)).toEqual(["A", "B", "C"]);
  });

  it("drops a missing recommended move without leaving a gap", () => {
    const advice = { nextInvestment: null, alternativeInvestments: [plan("B"), plan("C")] } as unknown as TrainerAdvice;
    expect(investmentScenarios(advice).map((item) => item.label)).toEqual(["B", "C"]);
  });

  it("caps the list at the given limit", () => {
    const advice = { nextInvestment: plan("A"), alternativeInvestments: [plan("B"), plan("C"), plan("D")] } as unknown as TrainerAdvice;
    expect(investmentScenarios(advice, 2).map((item) => item.label)).toEqual(["A", "B"]);
  });

  it("returns an empty list when there is nothing to compare", () => {
    const advice = { nextInvestment: null, alternativeInvestments: [] } as unknown as TrainerAdvice;
    expect(investmentScenarios(advice)).toEqual([]);
  });
});
