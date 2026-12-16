import { describe, expect, it } from "vitest";
import * as guide from "./guide";
import { buildCostRoadmap } from "./guide";

const rules = {
  company: { constructionCostIncreasePerCompany: 50 },
  upgradesConfig: {
    automatedEngine: {
      levels: {
        "1": { level: 1, steelCost: 0, constructionPointsCost: 0, stats: { dailyProd: 24 } },
        "2": { level: 2, steelCost: 20, constructionPointsCost: 20, stats: { dailyProd: 48 } },
        "3": { level: 3, steelCost: 40, constructionPointsCost: 40, stats: { dailyProd: 72 } },
        "4": { level: 4, steelCost: 80, constructionPointsCost: 80, stats: { dailyProd: 96 } },
        "5": { level: 5, steelCost: 160, constructionPointsCost: 160, stats: { dailyProd: 120 } },
        "6": { level: 6, steelCost: 320, constructionPointsCost: 320, stats: { dailyProd: 144 } },
        "7": { level: 7, steelCost: 640, constructionPointsCost: 680, stats: { dailyProd: 168 } },
      },
    },
    storage: { levels: {} },
    breakRoom: {
      levels: {
        "1": { level: 1, steelCost: 0, stats: { maxWorkers: 1 } },
        "2": { level: 2, steelCost: 20, stats: { maxWorkers: 2 } },
        "3": { level: 3, steelCost: 80, stats: { maxWorkers: 3 } },
      },
    },
  },
};

describe("buildCostRoadmap", () => {
  it("derives every key milestone from the game rules", () => {
    const roadmap = buildCostRoadmap(rules, { concrete: 2, steel: 2 });

    expect(roadmap).toHaveLength(20);
    expect(roadmap[0]).toMatchObject({ concreteCost: 0, steelCost: 20, investmentActions: 1, dailyPpGain: 24 });
    expect(roadmap[2]).toMatchObject({ concreteCost: 100, steelCost: 60, investmentActions: 3, dailyPpGain: 72, estimatedGold: 320 });
    expect(roadmap[4]).toMatchObject({ concreteCost: 0, steelCost: 240, investmentActions: 3, dailyPpGain: 72 });
    expect(roadmap[8]).toMatchObject({ concreteCost: 0, steelCost: 120, investmentActions: 6, dailyPpGain: 0, employeeSlotsGain: 6 });
    expect(roadmap[9]).toMatchObject({ concreteCost: 0, steelCost: 960, dailyPpGain: 144 });
    expect(roadmap[10]).toMatchObject({ concreteCost: 350, steelCost: 300, dailyPpGain: 120 });
    expect(roadmap[14]).toMatchObject({ concreteCost: 0, steelCost: 3200, dailyPpGain: 240 });
    expect(roadmap[16]).toMatchObject({ concreteCost: 0, steelCost: 800, employeeSlotsGain: 10, goldPerDailyPp: null });
    expect(roadmap[17]).toMatchObject({ concreteCost: 550, steelCost: 620, dailyPpGain: 144 });
    expect(roadmap[19]).toMatchObject({ concreteCost: 0, steelCost: 7680, dailyPpGain: 288 });
  });

  it("reaches twelve AE7 firms from one starting AE1 firm with exact totals", () => {
    const roadmap = buildCostRoadmap(rules, { concrete: 1, steel: 1 });

    expect(roadmap.reduce((sum, row) => sum + row.concreteCost, 0)).toBe(3850);
    expect(roadmap.reduce((sum, row) => sum + row.steelCost, 0)).toBe(16120);
    expect(roadmap.reduce((sum, row) => sum + row.dailyPpGain, 0)).toBe(1992);
  });

  it("uses live prices for gold efficiency without changing resource truth", () => {
    const [first] = buildCostRoadmap(rules, { concrete: 3, steel: 2 });

    expect(first.estimatedGold).toBe(40);
    expect(first.goldPerDailyPp).toBeCloseTo(40 / 24);
  });
});

describe("guide copy", () => {
  // Only the changelog may name removed systems.
  const allPoints = Object.entries(guide)
    .filter(([name]) => name !== "whatsNew")
    .map(([, value]) => value)
    .filter((value) => Array.isArray(value))
    .flat() as Array<Partial<guide.GuidePoint & guide.FormulaCard>>;
  const text = allPoints.map((point) => [point.title, point.body, point.formula, point.example].join(" ")).join(" | ");

  it("lists the latest game changes, including recruitment", () => {
    expect(guide.whatsNew.length).toBeGreaterThanOrEqual(6);
    expect(guide.whatsNew.map((point) => point.title).join(" ")).toMatch(/Regrutovanje/);
  });

  it("does not teach removed systems", () => {
    expect(text).not.toMatch(
      /Fidelity|Preduzetništvo|Liderstvo|prestiž|Roze energija|kod poslodavca|levelu 7|specijalizacij[au] (države|za)|Prva firma ide na beton|3 nova kandidata dnevno|1% tog poreza/,
    );
  });

  it("teaches self-work, employees and the manager job", () => {
    expect(text).toMatch(/samostaln/i);
    expect(text).toMatch(/zaposlen/i);
    expect(text).toMatch(/menadžer/i);
  });
});
