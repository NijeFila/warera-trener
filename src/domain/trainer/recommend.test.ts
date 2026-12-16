import { describe, expect, it } from "vitest";
import { activeCompanies, createTrainerAdvice } from "./recommend";
import { itemLabel } from "../../shared/format";
import type { GameConfigResponse, GameDatesResponse, PlayerProfile, PriceMap } from "../../api/warera/types";

function makeRules(): GameConfigResponse {
  return {
    user: {
      dailyXp: 100,
      marketMinLevel: 5,
      energyCostPerAction: 10,
      featureUnlockLevels: { market: 5, managerJob: 10, fightSkills: 10 },
    },
    company: {
      constructionCostIncreasePerCompany: 50,
    },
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
      storage: {
        levels: {
          "1": { level: 1, steelCost: 0, constructionPointsCost: 0, stats: { maxProduction: 200 } },
          "2": { level: 2, steelCost: 10, constructionPointsCost: 20, stats: { maxProduction: 400 } },
        },
      },
      breakRoom: {
        levels: {
          "1": { level: 1, steelCost: 0, stats: { maxWorkers: 1 } },
          "2": { level: 2, steelCost: 20, stats: { maxWorkers: 2 } },
          "3": { level: 3, steelCost: 80, stats: { maxWorkers: 3 } },
        },
      },
    },
    skills: {
      companies: {
        levels: {
          "0": { value: 2, unlockAtLevel: 5 },
          "1": { value: 3, unlockAtLevel: 5 },
          "2": { value: 4, unlockAtLevel: 5 },
        },
      },
      production: { levels: { "0": { value: 30 }, "1": { value: 33 }, "2": { value: 36 }, "3": { value: 39 }, "4": { value: 42 }, "5": { value: 45 }, "6": { value: 48 }, "7": { value: 51 }, "8": { value: 54 }, "9": { value: 57 }, "10": { value: 60 } } },
      energy: { levels: { "0": { value: 100 }, "1": { value: 110 }, "2": { value: 120 }, "3": { value: 130 }, "4": { value: 140 }, "5": { value: 150 }, "6": { value: 160 }, "7": { value: 170 }, "8": { value: 180 }, "9": { value: 190 }, "10": { value: 200 } } },
    },
    items: {
      concrete: {
        code: "concrete",
        type: "material",
        productionPoints: 10,
        productionNeeds: { limestone: 10 },
      },
      limestone: {
        code: "limestone",
        type: "material",
        productionPoints: 1,
        productionNeeds: {},
      },
      steel: {
        code: "steel",
        type: "material",
        productionPoints: 10,
        productionNeeds: { iron: 10 },
      },
      iron: {
        code: "iron",
        type: "material",
        productionPoints: 1,
        productionNeeds: {},
      },
      petroleum: {
        code: "petroleum",
        type: "material",
        productionPoints: 1,
        productionNeeds: {},
      },
      oil: {
        code: "oil",
        type: "material",
        productionPoints: 1,
        productionNeeds: { petroleum: 1 },
      },
    },
  };
}

function makeDates(): GameDatesResponse {
  return {
    nextDayAt: "2026-06-28T00:00:00.000Z",
    nextRegenAt: "2026-06-27T12:00:00.000Z",
    previousDayAt: "2026-06-27T00:00:00.000Z",
    nextCongressElectionsAt: "2026-07-05T00:00:00.000Z",
    nextPresidentialElectionsAt: "2026-07-01T00:00:00.000Z",
    nextMonthAt: "2026-07-01T00:00:00.000Z",
    dailyMissionRegenAt: "2026-06-28T00:00:00.000Z",
    weeklyMissionRegenAt: "2026-06-29T00:00:00.000Z",
  };
}

function makePrices(): PriceMap {
  return {
    concrete: 2,
    limestone: 0.5,
    iron: 0.8,
    steel: 1.5,
  };
}

function makeProfile(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return {
    userId: "u1",
    username: "Fila",
    avatarUrl: null,
    employerCompanyId: null,
    countryId: null,
    countryName: null,
    countryCode: null,
    marketTaxPercent: null,
    incomeTaxPercent: null,
    managerTaxPercent: null,
    level: 8,
    totalXp: 1200,
    dailyXpLeft: 200,
    createdAt: null,
    missionSets: { claimedAt: {}, generatedAt: {} },
    progression: {
      missionsClaimed: 0,
      missionXpClaimed: 0,
      milestoneTiersClaimed: 0,
      milestoneXpClaimed: 0,
      dailyRewardStreak: 0,
      dailyRewardBestStreak: 0,
      lastDailyRewardClaimedAt: null,
      worksCount: 0,
    },
    money: 500,
    wealth: {
      companies: 0,
      items: 0,
      money: 500,
      equipments: 0,
      weapons: 0,
      total: 500,
    },
    availableSkillPoints: 0,
    spentSkillPoints: 0,
    freeSkillResets: 0,
    companyLimit: 3,
    skills: {
      production: 1,
      energy: 1,
      companies: 1,
      management: 0,
    },
    managementValue: 1,
    strategicBonus: { production: 0, energy: 0, management: 0 },
    workCapacity: {
      productionPerAction: 33,
      energyMax: 110,
      energyCurrent: 40,
      energyRegenPerHour: 11,
    },
    warSkills: {
      attack: 0,
      criticalChance: 0,
      criticalDamages: 0,
      precision: 0,
      dodge: 0,
      lootChance: 0,
    },
    companies: [
      {
        id: "c1",
        name: "Firma 1",
        itemCode: "concrete",
        regionId: null,
        regionName: null,
        regionCountryId: null,
        regionCountryName: null,
        regionCountryCode: null,
        isCapitalRegion: false,
        isLinkedToCapital: true,
        aeLevel: 3,
        storageLevel: 1,
        breakRoomLevel: 1,
        stock: 30,
        storageCapacity: null,
        isStorageFull: false,
        isHomeCoreRegion: true,
        isRegionOccupied: false,
        incomeTaxPercent: null,
        freeMoves: 0,
      },
    ],
    ...overrides,
  };
}

describe("createTrainerAdvice", () => {
  it("puts disabled companies at the top of the fix list", () => {
    const base = makeProfile().companies[0];
    const companies = [
      base,
      { ...base, id: "c2", name: "Firma 2", disabledAt: "2026-12-07T12:09:16.762Z" },
      { ...base, id: "c3", name: "Firma 3", disabledAt: "2026-12-07T12:09:16.762Z" },
    ];
    const advice = createTrainerAdvice(makeProfile({ companies, companyLimit: 1 }), makePrices(), makeRules(), makeDates());

    expect(advice.improvementTips[0]).toMatchObject({ title: "2 firme su isključene", severity: "high" });
    expect(advice.improvementTips[0].body).toContain("dozvoljava 1 aktivnu firmu");
  });

  it("adds the mission set reward to the checklist and marks it done once claimed today", () => {
    const rules = {
      ...makeRules(),
      mission: { reward: { daily: { xp: 10, xpWhenFinished: 100, money: 25 }, weekly: { xp: 50, xpWhenFinished: 500, money: 80 } } },
    } as GameConfigResponse;
    const now = new Date("2026-12-16T15:00:00.000Z");
    const open = createTrainerAdvice(makeProfile(), makePrices(), rules, makeDates(), now);
    const claimed = createTrainerAdvice(
      makeProfile({
        missionSets: { claimedAt: { daily: "2026-12-16T10:00:00.000Z" }, generatedAt: { daily: "2026-12-16T00:00:30.000Z" } },
      }),
      makePrices(),
      rules,
      makeDates(),
      now,
    );

    const step = (advice: typeof open) => advice.earlyChecklist.find((item) => item.label === "Pokupi nagradu za ceo set misija");
    expect(step(open)).toMatchObject({ status: "current" });
    expect(step(open)?.body).toContain("dnevni 25 novca i 100 XP, nedeljni 80 novca i 500 XP");
    expect(step(claimed)).toMatchObject({ status: "done" });
  });

it("spends a pile of unspent skill points before saving for a company", () => {
    const advice = createTrainerAdvice(
      makeProfile({ level: 4, money: 10, availableSkillPoints: 13, skills: { production: 2, energy: 0, companies: 0, management: 0 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.recommendationType).toBe("skill");
    expect(advice.headline.startsWith("Uloži 13 poena")).toBe(true);
    expect(advice.skillSavingTip).toContain("Uloži ih odmah");
  });

  it("tells a player to save points when the next skill level costs more than they hold", () => {
    // Energija 5 costs 5 points; two points cannot buy it.
    const advice = createTrainerAdvice(
      makeProfile({ level: 7, money: 10, availableSkillPoints: 2, skills: { production: 5, energy: 4, companies: 1, management: 0 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).not.toMatch(/^Uloži/);
    expect(advice.skillMove).toBeNull();
    expect(advice.skillSavingTip).toContain("košta 5");
    expect(advice.skillSavingTip).toMatch(/sačuvaj/i);
    expect(advice.earlyChecklist.find((step) => step.label.includes("skill poen"))?.status).toBe("upcoming");
  });

  it("follows the game's iron and steel start instead of asking for concrete", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 3,
        companies: [
          { ...makeProfile().companies[0], id: "c1", name: "Gvožđe", itemCode: "iron", aeLevel: 1 },
          { ...makeProfile().companies[0], id: "c2", name: "Čelik", itemCode: "steel", aeLevel: 1 },
        ],
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.setupWarnings).toHaveLength(0);
    expect(advice.warnings.some((warning) => /beton/i.test(warning) && /prva firma/i.test(warning))).toBe(false);
    expect(advice.nextCompanyType).toBe(itemLabel("limestone"));
  });

  it("suggests the iron and steel start for a fresh account", () => {
    const advice = createTrainerAdvice(
      makeProfile({ level: 2, companies: [{ ...makeProfile().companies[0], itemCode: "iron", aeLevel: 1 }] }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextCompanyType).toBe(itemLabel("steel"));
  });

  it("warns that a chain cannot run when its input is neither made nor buyable yet", () => {
    const advice = createTrainerAdvice(
      makeProfile({ level: 3, companies: [{ ...makeProfile().companies[0], itemCode: "concrete", aeLevel: 1 }] }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.setupWarnings).toHaveLength(1);
    expect(advice.setupWarnings[0]).toContain(itemLabel("limestone"));
    expect(advice.setupWarnings[0]).toContain("nivou 5");
    expect(advice.nextCompanyType).toBe(itemLabel("limestone"));
  });

  it("does not mention mechanics the game no longer has", () => {
    const profiles = [
      makeProfile({ level: 2 }),
      // A concrete company with no limestone before the market: triggers the chain warning tip.
      makeProfile({ level: 3, companies: [{ ...makeProfile().companies[0], itemCode: "concrete", aeLevel: 1 }] }),
      // An almost idle company: triggers the weak-company tip.
      makeProfile({ level: 12, companies: [{ ...makeProfile().companies[0], itemCode: "limestone", aeLevel: 1 }] }),
      makeProfile({ level: 9, availableSkillPoints: 1 }),
      makeProfile({ level: 15, freeSkillResets: 1, warSkills: { attack: 1, criticalChance: 0, criticalDamages: 0, precision: 0, dodge: 0, lootChance: 0 } }),
    ];
    for (const profile of profiles) {
      const advice = createTrainerAdvice(profile, makePrices(), makeRules(), makeDates());
      const text = [
        advice.headline,
        advice.summary,
        advice.rationale,
        advice.companyGoalText,
        ...advice.warnings,
        ...advice.quickRules,
        ...advice.earlyChecklist.flatMap((step) => [step.label, step.body]),
        ...advice.progressSignals.map((signal) => signal.body),
        ...advice.economyAssumptions.map((row) => row.note),
        ...advice.improvementTips.flatMap((tip) => [tip.title, tip.body]),
      ].join("\n");
      // Employee specialization exists; country specialization, deposits and location bonuses do not.
      expect(text).not.toMatch(/preduzet|posao sa najbol|nivo(a|u)? 7|nalazišt|specijalizacij[au] držav|bonus lokacij|bonus koče|redosled firmi/i);
    }
  });

  it("counts a day of self-work in the income it plans purchases with", () => {
    const advice = createTrainerAdvice(
      makeProfile({ money: 10 }),
      makePrices(),
      makeRules(),
      makeDates(),
      new Date("2026-06-27T08:00:00.000Z"),
      { ppMoneyValue: 0.1 },
    );

    // 110 energy regenerates 11 an hour: 26.4 actions of 33 PP at 0.1 G each.
    expect(advice.economySummary.selfWorkValuePerDay).toBeCloseTo(87.12);
    expect(advice.economySummary.planningIncomePerDay).toBeCloseTo((advice.economySummary.sellableValuePerDay ?? 0) + 87.12);
  });

  it("keeps planning income on the market surplus alone when the PP value is unknown", () => {
    const advice = createTrainerAdvice(makeProfile(), makePrices(), makeRules(), makeDates());

    expect(advice.economySummary.selfWorkValuePerDay).toBeNull();
    expect(advice.economySummary.planningIncomePerDay).toBe(advice.economySummary.sellableValuePerDay);
  });

  it("asks for the free reset when the energy and production split is far from its best", () => {
    const advice = createTrainerAdvice(
      makeProfile({ level: 9, freeSkillResets: 3, skills: { production: 8, energy: 0, companies: 0, management: 0 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.skillBalance).toMatchObject({ bestEnergyLevel: 6, bestProductionLevel: 5 });
    expect(advice.recommendationType).toBe("skill");
    expect(advice.headline).toContain("besplatan reset");
    expect(advice.summary).toContain("33%");
  });

  it("tells a resetting player to buy their other skills back, so no company slot is lost", () => {
    const advice = createTrainerAdvice(
      makeProfile({ level: 9, freeSkillResets: 3, skills: { production: 8, energy: 0, companies: 2, management: 1 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.skillMove).toBe("reset");
    expect(advice.summary).toContain("Broj kompanija 2");
    expect(advice.summary).toContain("Menadžment 1");
  });

  it("reads the unlock levels a beginner plans around from the config", () => {
    const advice = createTrainerAdvice(makeProfile(), makePrices(), makeRules(), makeDates());

    expect(advice.unlocks).toEqual({ market: 5, managerJob: 10, fightSkills: 10 });
  });

  it("puts the manager job on the checklist once it unlocks", () => {
    const before = createTrainerAdvice(makeProfile({ level: 8 }), makePrices(), makeRules(), makeDates());
    const after = createTrainerAdvice(makeProfile({ level: 10 }), makePrices(), makeRules(), makeDates());

    expect(before.earlyChecklist.find((step) => step.label.includes("menadžer"))?.status).toBe("upcoming");
    expect(after.earlyChecklist.find((step) => step.label.includes("menadžer"))?.status).toBe("current");
  });

  it("adds a second employee slot once the first six companies reach automation 4", () => {
    const companies = Array.from({ length: 6 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "iron" : "steel",
      aeLevel: 4,
    }));
    const advice = createTrainerAdvice(
      makeProfile({ level: 16, money: 5000, companyLimit: 6, companies, skills: { production: 7, energy: 7, companies: 4, management: 0 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment?.label).toContain("break room");
    expect(advice.nextInvestment?.label).toContain("nivo 2");
    expect(advice.nextInvestment?.quantity).toBe(20);
    expect(advice.alternativeInvestments.some((plan) => plan.label.includes("automatizacije 5"))).toBe(true);
  });

  it("adds the third employee slot once ten companies stand at automation 6", () => {
    const companies = Array.from({ length: 10 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "iron" : "steel",
      aeLevel: 6,
      breakRoomLevel: 2,
    }));
    const advice = createTrainerAdvice(
      makeProfile({ level: 27, money: 5000, companyLimit: 10, companies, skills: { production: 8, energy: 8, companies: 8, management: 0 } }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect([advice.nextInvestment, ...advice.alternativeInvestments].some((plan) => plan?.label.includes("nivo 3"))).toBe(true);
  });

  it("leaves break rooms out while the company's automation is still low", () => {
    const advice = createTrainerAdvice(makeProfile(), makePrices(), makeRules(), makeDates());
    expect([advice.nextInvestment, ...advice.alternativeInvestments].some((plan) => plan?.label.includes("break room"))).toBe(false);
  });

  it("uses WarEra's disabledAt state instead of guessing active companies by strength", () => {
    const base = makeProfile().companies[0];
    const profile = makeProfile({
      companyLimit: 2,
      companies: [
        { ...base, id: "active-weak", name: "Active weak", aeLevel: 3, disabledAt: null },
        { ...base, id: "disabled-strong", name: "Disabled strong", aeLevel: 7, disabledAt: "2026-08-16T00:00:00.000Z" },
        { ...base, id: "active-strong", name: "Active strong", aeLevel: 6, disabledAt: null },
      ],
    });

    expect(activeCompanies(profile).map((company) => company.id)).toEqual(["active-weak", "active-strong"]);
  });

  it("prioritizes building a new company when cash is enough", () => {
    const advice = createTrainerAdvice(makeProfile(), makePrices(), makeRules(), makeDates());
    expect(advice.recommendationType).toBe("build");
    expect(advice.headline).toContain("Pravi novu kompaniju sada");
    expect(advice.nextCompanyType).toBe("krečnjak");
    expect(advice.investmentReason).toContain("Nova kompanija");
    expect(advice.progressSignals[0]?.label).toBe("Market na nivou 5");
    expect(advice.progressSignals[0]?.status).toBe("done");
    expect(advice.resourceFlow[0]?.itemCode).toBe("limestone");
    expect(advice.improvementTips[0]?.title.toLowerCase()).toContain("krečnjak");
    expect(advice.companyEconomics[0]?.itemCode).toBe("concrete");
    expect(advice.economyAssumptions).toHaveLength(4);
  });

  it("prioritizes storage when a company is full", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        companies: [
          {
            ...makeProfile().companies[0],
            isStorageFull: true,
          },
        ],
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.recommendationType).toBe("storage");
    expect(advice.headline).toContain("Prvo proširi skladište");
    expect(advice.warnings[0]).toContain("puna");
  });

  it("switches next skill to company skill when company slots are full", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        money: 0,
        companyLimit: 1,
        availableSkillPoints: 1,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextSkill.code).toBe("companies");
    expect(advice.nextSkillLabel).toBe("Broj kompanija 2");
  });

  it("does not recommend company skill above level 10", () => {
    const companies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      aeLevel: 7,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 36,
        money: 0,
        availableSkillPoints: 1,
        companyLimit: 12,
        companies,
        skills: {
          ...makeProfile().skills,
          companies: 10,
          production: 7,
          energy: 6,
        },
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextSkillLabel).not.toBe("Broj kompanija 11");
    expect(advice.nextSkill).toEqual({ code: "production", level: 8 });
    expect(advice.nextSkillReason).toContain("Broj kompanija");
  });

  it("calculates next upgrade investment when company build step is complete", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        companies: [
          {
            ...makeProfile().companies[0],
            aeLevel: 3,
          },
          {
            ...makeProfile().companies[0],
            id: "c2",
            name: "Firma 2",
            itemCode: "limestone",
            aeLevel: 2,
          },
        ],
        companyLimit: 3,
        money: 500,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment?.kind).toBe("upgrade");
    expect(advice.nextInvestment?.label).toContain("Firma 2");
    expect(advice.nextInvestment?.estimatedCost).toBe(60);
    expect(advice.nextInvestment?.affordableNow).toBe(true);
    expect(advice.alternativeInvestments[0]?.label).toContain("kompaniju 3");
  });

  it("reports money shortfall for an unaffordable next build step", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        money: 20,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment?.kind).toBe("build");
    expect(advice.nextInvestment?.affordableNow).toBe(false);
    expect(advice.nextInvestment?.moneyShortfall).toBe(180);
    expect(advice.warnings[0]).toContain("180.00");
  });

  it("marks missions as critical before the level 5 market unlock", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 3,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.missionSignal.urgency).toBe("high");
    expect(advice.missionPriorityMode).toBe(true);
    expect(advice.missionBoard.cards[0]?.value).toBe("3/5");
    expect(advice.missionBoard.cards[1]?.label).toBe("Dnevni reset");
    expect(advice.missionSignal.body).toContain("nivoa 5");
    expect(advice.progressSignals[0]?.status).toBe("current");
    expect(advice.earlyChecklist[0]?.label).toContain("misije");
    expect(advice.earlyChecklist[1]?.label).toContain("energiju");
    expect(advice.earlyChecklist.some((step) => /zaposl/i.test(step.label))).toBe(true);
  });

  it("does not show starter company order warnings for higher-level profiles", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 35,
        companyLimit: 4,
        companies: [
          { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "iron", aeLevel: 5 },
          { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "steel", aeLevel: 5 },
          { ...makeProfile().companies[0], id: "c3", name: "Firma 3", itemCode: "petroleum", aeLevel: 5 },
          { ...makeProfile().companies[0], id: "c4", name: "Firma 4", itemCode: "oil", aeLevel: 5 },
        ],
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.setupWarnings).toHaveLength(0);
    expect(advice.warnings.some((warning) => warning.includes("Prva firma treba da bude beton"))).toBe(false);
    expect(advice.warnings.some((warning) => warning.includes("Druga firma treba da bude krečnjak"))).toBe(false);
  });

  it("stops pushing more companies when the full eco block is finished", () => {
    const fullCompanies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: "steel",
      aeLevel: 7,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 35,
        companyLimit: 12,
        companies: fullCompanies,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.recommendationType).toBe("steady");
    expect(advice.headline).toBe("Prešo si igricu brt, šta tražiš ovde?");
    expect(advice.summary).toContain("12 firmi");
  });

  it("shows the closing message for 12 companies at AE7 even when the active limit is lower", () => {
    const fullCompanies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: "steel",
      aeLevel: 7,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 35,
        companyLimit: 10,
        companies: fullCompanies,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).toBe("Prešo si igricu brt, šta tražiš ovde?");
    expect(advice.summary).toContain("12 firmi");
  });

  it("does not treat a capped mid-game six-company account as fully finished", () => {
    const companies = Array.from({ length: 6 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "concrete" : "limestone",
      aeLevel: 7,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 30,
        companyLimit: 6,
        companies,
        money: 0,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).not.toBe("Prešo si igricu brt, šta tražiš ovde?");
    expect(advice.companyGoalText).toContain("10");
    expect(advice.progressSignals[2]?.body).toContain("novi slot");
  });

  it("builds company three before upgrading two-company AE3 core to AE4", () => {
    const companies = [
      { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "concrete", aeLevel: 3 },
      { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "limestone", aeLevel: 3 },
    ];

    const advice = createTrainerAdvice(
      makeProfile({
        level: 8,
        companyLimit: 3,
        companies,
        money: 500,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment?.kind).toBe("build");
    expect(advice.nextInvestment?.label).toContain("kompaniju 3");
  });

  it("keeps bottleneck advice ahead of setup warnings when tips are capped", () => {
    const companies = [
      { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "iron", aeLevel: 1, isStorageFull: true },
      { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "steel", aeLevel: 7 },
    ];

    const advice = createTrainerAdvice(
      makeProfile({
        level: 10,
        companyLimit: 2,
        companies,
        skills: { ...makeProfile().skills, energy: 5 },
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.improvementTips).toHaveLength(3);
    expect(advice.improvementTips.some((tip) => tip.body.includes("trpi") || tip.body.includes("Bez toga deo lanca"))).toBe(true);
  });

  it("does not recommend the companies skill before its unlock level", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 4,
        companyLimit: 2,
        availableSkillPoints: 1,
        companies: [
          { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "concrete", aeLevel: 4 },
          { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "limestone", aeLevel: 4 },
        ],
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextSkill.code).not.toBe("companies");
  });

  it("finishes automation 4 on all six companies before suggesting automation 5", () => {
    const companies = Array.from({ length: 6 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "steel" : "iron",
      aeLevel: index === 3 ? 3 : 4,
    }));

    const advice = createTrainerAdvice(
      makeProfile({ level: 15, companyLimit: 6, companies }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment?.label).toContain("automatizacije 4");
    expect(advice.nextInvestment?.label).not.toContain("automatizacije 5");
  });

  it("mentions extra companies when the player has more than six companies before finishing AE5 on the core block", () => {
    const companies = [
      { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "concrete", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "limestone", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c3", name: "Firma 3", itemCode: "concrete", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c4", name: "Firma 4", itemCode: "limestone", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c5", name: "Firma 5", itemCode: "steel", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c6", name: "Firma 6", itemCode: "iron", aeLevel: 5 },
      { ...makeProfile().companies[0], id: "c7", name: "Firma 7", itemCode: "steel", aeLevel: 4 },
      { ...makeProfile().companies[0], id: "c8", name: "Firma 8", itemCode: "iron", aeLevel: 5 },
      { ...makeProfile().companies[0], id: "c9", name: "Firma 9", itemCode: "steel", aeLevel: 5 },
    ];

    const advice = createTrainerAdvice(
      makeProfile({
        level: 19,
        companyLimit: 9,
        money: 95.48,
        companies,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.companyGoalText).toContain("Imaš 9 kompanija");
    expect(advice.companyGoalText).toContain("Kompanije 7-9");
    expect(advice.progressSignals[2]?.body).toContain("Imaš 9 firmi");
    expect(advice.companyMilestones[3]?.label.includes("Lv ")).toBe(false);
  });

  it("does not default nine-company profiles to the war branch after the core AE5 block is done", () => {
    const companies = Array.from({ length: 9 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "steel" : "iron",
      aeLevel: index < 6 ? 5 : 4,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 19,
        companyLimit: 9,
        money: 95.48,
        companies,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).toContain("skill poen za broj kompanija");
    expect(advice.summary).toContain("9/9 firmi");
    expect(advice.companyGoalText).toContain("širi se do 10");
    expect(advice.nextInvestment).toBeNull();
    expect(advice.alternativeInvestments[0]?.label).toContain("break room");
    expect(advice.alternativeInvestments.some((plan) => plan.label.includes("Ratna grana"))).toBe(true);
  });

  it("counts AE milestones across active companies instead of requiring the in-game order", () => {
    const aeLevels = [5, 5, 5, 5, 5, 2, 5, 4, 4];
    const companies = aeLevels.map((aeLevel, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "steel" : "iron",
      aeLevel,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 19,
        companyLimit: 9,
        money: 95.48,
        companies,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.companyGoalText).toContain("10");
    expect(advice.nextInvestment).toBeNull();
    expect(advice.alternativeInvestments[0]?.label).toContain("break room");
    expect(advice.alternativeInvestments.some((plan) => plan.label.includes("Ratna grana"))).toBe(true);
  });

  it("warns when early-game profile has invested war skills", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 15,
        freeSkillResets: 1,
        warSkills: {
          attack: 2,
          criticalChance: 1,
          criticalDamages: 0,
          precision: 0,
          dodge: 0,
          lootChance: 0,
        },
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.recommendationType).toBe("skill");
    expect(advice.headline).toContain("skill reset");
    expect(advice.summary).toContain("besplatan skill reset");
    expect(advice.skillWarning).toContain("ratni skillovi usporavaju ovaj ekonomski plan");
    expect(advice.skillWarning).toContain("Imaš besplatan skill reset");
    expect(advice.skillWarning).toContain("Attack");
    expect(advice.skillWarning).toContain("Critical chance");
    expect(advice.warnings[0]).toContain("ratni skillovi usporavaju ovaj ekonomski plan");
  });

  it("does not warn about beton and krečnjak order when both already exist in the company block", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 15,
        companyLimit: 4,
        companies: [
          { ...makeProfile().companies[0], id: "c1", name: "Firma 1", itemCode: "iron", aeLevel: 4 },
          { ...makeProfile().companies[0], id: "c2", name: "Firma 2", itemCode: "steel", aeLevel: 4 },
          { ...makeProfile().companies[0], id: "c3", name: "Firma 3", itemCode: "limestone", aeLevel: 4 },
          { ...makeProfile().companies[0], id: "c4", name: "Firma 4", itemCode: "concrete", aeLevel: 4 },
        ],
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.setupWarnings).toHaveLength(0);
    expect(advice.warnings.some((warning) => warning.includes("Prva firma treba da bude beton"))).toBe(false);
    expect(advice.warnings.some((warning) => warning.includes("Druga firma treba da bude krečnjak"))).toBe(false);
  });

  it("calculates resource flow and company economics from recipes and market prices", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        companies: [
          { ...makeProfile().companies[0], id: "c1", name: "Iron", itemCode: "iron", aeLevel: 1 },
          {
            ...makeProfile().companies[0],
            id: "c2",
            name: "Steel",
            itemCode: "steel",
            aeLevel: 7,
          },
          {
            ...makeProfile().companies[0],
            id: "c3",
            name: "Steel 2",
            itemCode: "steel",
            aeLevel: 7,
          },
        ],
        companyLimit: 4,
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    const iron = advice.resourceFlow.find((row) => row.itemCode === "iron");
    const steel = advice.companyEconomics.find((row) => row.itemCode === "steel");
    const ironTip = advice.improvementTips.find((tip) => tip.title.toLowerCase().includes("gvo") || tip.body.toLowerCase().includes("trpi"));

    expect(iron?.usedPerDay).toBe(336);
    expect(iron?.status).toBe("bottleneck");
    expect(ironTip?.title.toLowerCase()).toContain("gvo");
    expect(ironTip?.body.toLowerCase()).toContain("trpi");
    expect(steel?.dailyOutput).toBe(16.8);
    expect(steel?.inputCostPerDay).toBe(134.4);
    expect(steel?.outputValuePerDay).toBe(25.2);
    expect(advice.economySummary.sellableValuePerDay).toBe(50.4);
    expect(advice.economySummary.internalUseValuePerDay).toBe(19.2);
    expect(advice.economySummary.marketInputShortfallValuePerDay).toBe(249.6);
    expect(advice.economySummary.grossProductionValuePerDay).toBe(69.6);
  });

  it("extends the economy skill plan through level 25", () => {
    const advice = createTrainerAdvice(
      makeProfile({
        level: 23,
        skills: {
          production: 7,
          energy: 6,
          companies: 1,
          management: 0,
        },
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextSkill).toEqual({ code: "energy", level: 7 });
    expect(advice.nextSkillLabel).toBe("Energija 7");
    expect(advice.skillRoadmap.at(-1)).toMatchObject({ code: "production", level: 9 });
    expect(advice.skillRoadmap.some((step) => (step.code as string) === "entrepreneurship")).toBe(false);
  });

  it("does not recommend AE upgrades for companies beyond the active company limit", () => {
    const companies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index === 0 ? "concrete" : index === 1 ? "limestone" : index % 2 === 0 ? "iron" : "steel",
      aeLevel: index < 6 ? 7 : 6,
    }));

    const advice = createTrainerAdvice(
      makeProfile({
        level: 35,
        companyLimit: 6,
        companies,
        warSkills: {
          attack: 7,
          criticalChance: 6,
          criticalDamages: 5,
          precision: 4,
          dodge: 5,
          lootChance: 4,
        },
      }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.nextInvestment).toBeNull();
    expect(advice.headline).not.toBe("Prešo si igricu brt, šta tražiš ovde?");
    expect(advice.companyEconomics).toHaveLength(6);
  });

  it("does not expose a war investment as the next purchase while 9-company expansion is slot-blocked", () => {
    const companies = Array.from({ length: 9 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "iron" : "steel",
      aeLevel: 5,
    }));
    const advice = createTrainerAdvice(
      makeProfile({ level: 21, companyLimit: 9, companies }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).toContain("skill poen za broj kompanija");
    expect(advice.nextInvestment).toBeNull();
    expect(advice.alternativeInvestments[0]?.label).toContain("break room");
    expect(advice.alternativeInvestments.some((plan) => plan.label.includes("Ratna grana"))).toBe(true);
  });

  it("identifies a fully upgraded 5-company account as blocked by its next company slot", () => {
    const companies = Array.from({ length: 5 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      aeLevel: 5,
    }));
    const advice = createTrainerAdvice(
      makeProfile({ level: 16, companyLimit: 5, companies, availableSkillPoints: 0 }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).toContain("skill poen za broj kompanija");
    expect(advice.nextInvestment).toBeNull();
  });

  it("keeps the closing message but ends the planned skill roadmap after level 25", () => {
    const companies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      aeLevel: 7,
    }));
    const advice = createTrainerAdvice(
      makeProfile({ level: 31, companyLimit: 12, companies }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.headline).toBe("Prešo si igricu brt, šta tražiš ovde?");
    expect(advice.skillRoadmap).toEqual([]);
    expect(advice.nextSkillLabel).toBe("Početni plan je završen");
  });
});

describe("follow-up move", () => {
  it("names the next upcoming company milestone after the current one", () => {
    const advice = createTrainerAdvice(makeProfile(), makePrices(), makeRules(), makeDates());

    // makeProfile() has one company at aeLevel 3, so milestone 0 is done, 1 is current and 2 is upcoming.
    expect(advice.companyMilestones[0]).toMatchObject({ label: "Prva firma na automatizaciju 3", status: "done" });
    expect(advice.companyMilestones[1]).toMatchObject({ label: "Druga firma na automatizaciju 3", status: "current" });
    expect(advice.companyMilestones[2]).toMatchObject({ label: "Treća firma i prve 3 firme na automatizaciju 4", status: "upcoming" });

    expect(advice.followUp).toEqual({
      label: "Treća firma i prve 3 firme na automatizaciju 4",
      reason: "sledeći potez posle ovog",
    });

    // The follow-up is the milestone after the current one, never the current or a finished one.
    expect(advice.followUp?.label).not.toBe("Druga firma na automatizaciju 3");
    expect(advice.followUp?.label).not.toBe("Prva firma na automatizaciju 3");
  });

  it("falls back to the next unfinished checklist step when no milestone remains", () => {
    const companies = Array.from({ length: 10 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      name: `Firma ${index + 1}`,
      itemCode: index % 2 === 0 ? "concrete" : "limestone",
      aeLevel: 6,
    }));

    const advice = createTrainerAdvice(
      makeProfile({ level: 19, companyLimit: 10, companies }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.companyMilestones.some((milestone) => milestone.status === "upcoming")).toBe(false);

    const step = advice.earlyChecklist.find((item) => item.status !== "done");
    expect(step).toBeDefined();

    expect(advice.followUp).not.toBeNull();
    expect(advice.followUp?.label).toBe(step?.label);
    expect(advice.followUp?.reason).toBe("sledeći potez posle ovog");
  });

  it("is null when the beginner plan is finished", () => {
    const companies = Array.from({ length: 12 }, (_, index) => ({
      ...makeProfile().companies[0],
      id: `c${index + 1}`,
      aeLevel: 7,
    }));

    const advice = createTrainerAdvice(
      makeProfile({ level: 31, companyLimit: 12, companies }),
      makePrices(),
      makeRules(),
      makeDates(),
    );

    expect(advice.followUp).toBeNull();
  });
});

