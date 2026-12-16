import { describe, expect, it } from "vitest";
import { buildFacts } from "./factsForMove";
import type { InvestmentPlan, ResourceFlowRow, TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

function profileWithMoney(money: number) {
  return { money } as PlayerProfile;
}

function baseAdvice(overrides: Partial<TrainerAdvice> = {}): TrainerAdvice {
  return {
    recommendationType: "steady",
    nextSkillLabel: "",
    nextSkillReason: "",
    nextInvestment: null,
    economySummary: { sellableValuePerDay: null, planningIncomePerDay: null } as TrainerAdvice["economySummary"],
    resourceFlow: [],
    followUp: null,
    ...overrides,
  } as TrainerAdvice;
}

function investment(overrides: Partial<InvestmentPlan> = {}): InvestmentPlan {
  return {
    kind: "build",
    label: "Nova kompanija",
    itemCode: "concrete",
    quantity: 1,
    estimatedCost: 320,
    affordableNow: true,
    moneyShortfall: null,
    priority: 1,
    reason: "Sledeći korak.",
    ...overrides,
  };
}

function byKey(facts: ReturnType<typeof buildFacts>, key: string) {
  return facts.find((fact) => fact.key === key);
}

describe("buildFacts", () => {
  it("build: an affordable investment shows the cost and the remaining-money consequence", () => {
    const advice = baseAdvice({
      recommendationType: "build",
      nextInvestment: investment({ kind: "build", estimatedCost: 320, affordableNow: true, moneyShortfall: null }),
    });
    const facts = buildFacts(profileWithMoney(1240), advice);

    const cost = byKey(facts, "cost");
    expect(cost?.label).toBe("Košta");
    expect(cost?.value).toBe("320 G");
    expect(cost?.consequence).toBe("imaš 1.240 G, ostaje ti 920 G");
  });

  it("upgrade: an affordable investment shows the cost and the remaining-money consequence", () => {
    const advice = baseAdvice({
      recommendationType: "upgrade",
      nextInvestment: investment({ kind: "upgrade", estimatedCost: 100, affordableNow: true, moneyShortfall: null }),
    });
    const facts = buildFacts(profileWithMoney(500), advice);

    const cost = byKey(facts, "cost");
    expect(cost?.value).toBe("100 G");
    expect(cost?.consequence).toBe("imaš 500 G, ostaje ti 400 G");
  });

  it("an investment with estimatedCost: null emits no cost row", () => {
    const advice = baseAdvice({
      recommendationType: "build",
      nextInvestment: investment({ estimatedCost: null, affordableNow: false, moneyShortfall: 200 }),
    });
    const facts = buildFacts(profileWithMoney(100), advice);

    expect(byKey(facts, "cost")).toBeUndefined();
  });

  it("not affordable with a shortfall and a usable daily rate reports a day estimate", () => {
    const advice = baseAdvice({
      recommendationType: "build",
      nextInvestment: investment({ estimatedCost: 1000, affordableNow: false, moneyShortfall: 200 }),
      economySummary: { sellableValuePerDay: 5, planningIncomePerDay: 50 } as TrainerAdvice["economySummary"],
    });
    const facts = buildFacts(profileWithMoney(800), advice);

    const when = byKey(facts, "when");
    expect(when?.label).toBe("Kad");
    expect(when?.value).toBe("za oko 4 dana");
    expect(when?.consequence).toBe("uz samostalni rad i prodaju viška");
  });

  it("not affordable with no usable rate does not claim a rate it does not have", () => {
    const advice = baseAdvice({
      recommendationType: "build",
      nextInvestment: investment({ estimatedCost: 1000, affordableNow: false, moneyShortfall: 200 }),
      economySummary: { sellableValuePerDay: null, planningIncomePerDay: null } as TrainerAdvice["economySummary"],
    });
    const facts = buildFacts(profileWithMoney(800), advice);

    const when = byKey(facts, "when");
    expect(when?.value).toBe("kada skupiš novac");
    expect(when?.value).not.toMatch(/za oko/);
  });

  it("skill: the skill row uses nextSkillLabel and nextSkillReason", () => {
    const advice = baseAdvice({
      recommendationType: "skill",
      nextSkillLabel: "Proizvodnja 3",
      nextSkillReason: "Sledeći nivo proizvodnje ti otvara veći output.",
    });
    const facts = buildFacts(profileWithMoney(0), advice);

    const skill = byKey(facts, "skill");
    expect(skill?.label).toBe("Uloži");
    expect(skill?.value).toBe("Proizvodnja 3");
    expect(skill?.consequence).toBe("Sledeći nivo proizvodnje ti otvara veći output.");
  });

  it("storage: the storage row appears", () => {
    const advice = baseAdvice({ recommendationType: "storage" });
    const facts = buildFacts(profileWithMoney(0), advice);

    const storage = byKey(facts, "storage");
    expect(storage?.label).toBe("Uradi");
    expect(storage?.value).toBe("Proširi puno skladište");
  });

  it("a bottleneck in resourceFlow produces a Koči te row naming that resource", () => {
    const resourceFlow: ResourceFlowRow[] = [
      { itemCode: "iron", label: "gvožđe", producedPerDay: 10, usedPerDay: 25, netPerDay: -15, sufficiencyPercent: 40, status: "bottleneck" },
    ];
    const advice = baseAdvice({ resourceFlow });
    const facts = buildFacts(profileWithMoney(0), advice);

    const blocker = byKey(facts, "blocker");
    expect(blocker?.label).toBe("Koči te");
    expect(blocker?.value).toBe("gvožđe, -15.0 dnevno");
  });

  it("advice.followUp present adds a Pa onda row", () => {
    const advice = baseAdvice({ followUp: { label: "Sledeća kompanija", reason: "Posle ovog koraka." } });
    const facts = buildFacts(profileWithMoney(0), advice);

    const next = byKey(facts, "next");
    expect(next?.label).toBe("Pa onda");
    expect(next?.value).toBe("Sledeća kompanija");
    expect(next?.consequence).toBe("Posle ovog koraka.");
  });

  it("advice.followUp null omits the Pa onda row", () => {
    const advice = baseAdvice({ followUp: null });
    const facts = buildFacts(profileWithMoney(0), advice);

    expect(byKey(facts, "next")).toBeUndefined();
  });
});

describe("skill moves", () => {
  it("states the reset target, not the next roadmap step, when the move is a free reset", () => {
    const facts = buildFacts(profileWithMoney(10), baseAdvice({
      recommendationType: "skill",
      skillMove: "reset",
      nextSkillLabel: "Energija 1",
      skillBalance: { gainPercent: 33.3, currentPpPerDay: 1296, bestPpPerDay: 1728, currentEnergyLevel: 0, currentProductionLevel: 8, bestEnergyLevel: 6, bestProductionLevel: 5 },
    }));
    const first = facts[0];
    expect(first).toMatchObject({ key: "skill", label: "Uradi", value: "Reset: energija 6, proizvodnja 5" });
    expect(first.consequence).toContain("33%");
    expect(facts.find((fact) => fact.key === "when")).toMatchObject({ value: "odmah", consequence: "ne košta ništa" });
  });

  it("names the whole pile of points when the move is to spend them", () => {
    const facts = buildFacts({ money: 10, availableSkillPoints: 13 } as PlayerProfile, baseAdvice({
      recommendationType: "skill",
      skillMove: "spend",
      nextSkillLabel: "Energija 1",
      nextSkillReason: "Prati početni redosled poena.",
    }));
    expect(facts[0]).toMatchObject({ key: "skill", label: "Uloži", value: "13 poena, prvi u Energija 1" });
  });
});
