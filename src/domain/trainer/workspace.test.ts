import { describe, expect, it } from "vitest";
import type { PlayerProfile } from "../../api/warera/types";
import type { SkillRoadmapStep, TrainerAdvice } from "./recommend";
import {
  buildAchievements,
  buildDailyLessons,
  buildLessons,
  buildProgressReport,
  buildTrainerGoals,
  compareProgress,
  createProgressSnapshot,
  estimatedAffordabilityDays,
  latestPriorDaySnapshot,
  otherSkills,
  upsertDailySnapshot,
} from "./workspace";

function profileAt(level: number, companyLevels: number[]): PlayerProfile {
  return {
    userId: `player-${level}`,
    level,
    companyLimit: 12,
    money: 32,
    wealth: { total: 15_000 },
    companies: companyLevels.map((aeLevel, index) => ({ id: String(index), itemCode: index === 0 ? "concrete" : index === 1 ? "limestone" : "steel", aeLevel })),
  } as unknown as PlayerProfile;
}

const advice = {
  headline: "Unapredi sledeću firmu",
  economySummary: { sellableValuePerDay: 100, planningIncomePerDay: 100 },
  nextInvestment: null,
  unlocks: { market: 5, managerJob: 10, fightSkills: 10 },
} as unknown as TrainerAdvice;

describe("trainer workspace", () => {
  it("estimates whole days until an investment is affordable", () => {
    expect(estimatedAffordabilityDays(286, 160)).toBe(2);
    expect(estimatedAffordabilityDays(286, 0)).toBeNull();
    expect(estimatedAffordabilityDays(0, 160)).toBeNull();
  });

  it("compares saved profile progress", () => {
    expect(compareProgress(
      { capturedAt: "2026-07-01", level: 10, wealth: 100, companyCount: 3, automationTotal: 9 },
      { capturedAt: "2026-07-02", level: 11, wealth: 145, companyCount: 4, automationTotal: 13 },
    )).toEqual({ level: 1, wealth: 45, companies: 1, automation: 4 });
  });

  it("keeps one local progress point per day", () => {
    const first = { capturedAt: "2026-07-01T08:00:00.000Z", level: 10, wealth: 100, companyCount: 3, automationTotal: 9 };
    const laterSameDay = { capturedAt: "2026-07-01T18:00:00.000Z", level: 11, wealth: 120, companyCount: 3, automationTotal: 10 };
    const nextDay = { capturedAt: "2026-07-02T08:00:00.000Z", level: 11, wealth: 150, companyCount: 4, automationTotal: 13 };
    expect(upsertDailySnapshot([first], laterSameDay)).toEqual([laterSameDay]);
    expect(upsertDailySnapshot([first, laterSameDay], nextDay)).toEqual([laterSameDay, nextDay]);
  });

  it("builds a plain progress report from stored visits", () => {
    const start = { capturedAt: "2026-07-01T08:00:00.000Z", level: 10, wealth: 100, companyCount: 3, automationTotal: 9 };
    const current = { capturedAt: new Date().toISOString(), level: 12, wealth: 190, companyCount: 5, automationTotal: 16 };
    expect(buildProgressReport([start], current, 30).change).toEqual({ level: 2, wealth: 90, companies: 2, automation: 7 });
  });

  it("offers only unfinished long-term goals", () => {
    const goals = buildTrainerGoals(profileAt(37, [6, 6, 6, 6, 6, 6, 6, 6, 5, 5]), advice);
    expect(goals.map((goal) => goal.id)).not.toContain("market");
    expect(goals.map((goal) => goal.id)).not.toContain("eco-core");
    expect(goals.map((goal) => goal.id)).toContain("eco-10");
    expect(goals.map((goal) => goal.id)).toContain("company-space");
  });

  it("uses the live market unlock level in goals and achievements", () => {
    const profile = profileAt(8, [3]);
    const marketGoal = buildTrainerGoals(profile, advice, 9).find((goal) => goal.id === "market");
    expect(marketGoal).toMatchObject({ currentLabel: "Nivo 8 od 9", complete: false });
    expect(buildAchievements(profile, undefined, 9).find((item) => item.id === "market")?.earned).toBe(false);
  });

  it("uses only currently active companies in goals and progress", () => {
    const profile = { ...profileAt(47, [7, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 6]), companyLimit: 7 };
    const goals = buildTrainerGoals(profile, advice);
    expect(goals.find((goal) => goal.id === "eco-10")?.currentLabel).toContain("7/10 firmi");
    expect(createProgressSnapshot(profile).companyCount).toBe(7);
  });

  it("shows only a finished state after the full beginner plan", () => {
    const profile = { ...profileAt(50, Array.from({ length: 12 }, () => 7)), companyLimit: 6 };
    expect(buildTrainerGoals(profile, advice).map((goal) => goal.id)).toEqual(["complete"]);
  });

  it("covers the beginner journey through level 25", () => {
    const profile = profileAt(25, [6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
    const achievements = buildAchievements(profile);
    expect(achievements.find((item) => item.id === "level-twenty-five")?.earned).toBe(true);
    expect(achievements.length).toBeGreaterThanOrEqual(15);
    expect(buildLessons(profile, advice).length).toBeGreaterThanOrEqual(6);
  });

  it("rotates a level-based daily learning set", () => {
    const earlyProfile = profileAt(5, [2]);
    const growthProfile = profileAt(15, [5, 5, 5, 5, 5, 5]);
    const firstDay = buildDailyLessons(earlyProfile, advice, "2026-07-13");
    const nextDay = buildDailyLessons(earlyProfile, advice, "2026-07-14");
    const growthDay = buildDailyLessons(growthProfile, advice, "2026-07-13");
    expect(firstDay).toHaveLength(3);
    expect(firstDay.map((lesson) => lesson.id)).not.toEqual(nextDay.map((lesson) => lesson.id));
    expect(firstDay.every((lesson) => lesson.minLevel === 0)).toBe(true);
    expect(growthDay.some((lesson) => lesson.minLevel === 13)).toBe(true);
    expect(growthDay.some((lesson) => lesson.minLevel < 13)).toBe(true);
  });

  it("awards learning achievements for daily and full completion", () => {
    const profile = profileAt(25, [6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
    const achievements = buildAchievements(profile, { completedDays: 5, masteredLessons: 24, journeyComplete: true });
    expect(achievements.find((item) => item.id === "first-learning-day")?.earned).toBe(true);
    expect(achievements.find((item) => item.id === "five-learning-days")?.earned).toBe(true);
    expect(achievements.find((item) => item.id === "learning-journey")?.earned).toBe(true);
  });

  it("finds the last recorded visit before today, ignoring anything captured today", () => {
    const today = new Date("2026-08-29T18:00:00.000Z");
    const yesterday = { capturedAt: "2026-08-28T09:00:00.000Z", level: 10, wealth: 100, companyCount: 3, automationTotal: 9 };
    const earlierToday = { capturedAt: "2026-08-29T08:00:00.000Z", level: 11, wealth: 120, companyCount: 3, automationTotal: 10 };
    expect(latestPriorDaySnapshot([yesterday, earlierToday], today)).toEqual(yesterday);
  });

  it("has no prior visit to report on the very first day", () => {
    const today = new Date("2026-08-29T18:00:00.000Z");
    const earlierToday = { capturedAt: "2026-08-29T08:00:00.000Z", level: 11, wealth: 120, companyCount: 3, automationTotal: 10 };
    expect(latestPriorDaySnapshot([earlierToday], today)).toBeNull();
  });

  it("lists every skill besides the focused one, including management, with level and next step", () => {
    const profile = {
      companyLimit: 9,
      skills: { production: 4, energy: 3, companies: 2, management: 5 },
      managementValue: 6,
    } as unknown as PlayerProfile;
    const roadmap = [
      { code: "energy", level: 4, label: "Energija 4", status: "upcoming" },
    ] as SkillRoadmapStep[];
    const others = otherSkills(profile, undefined, roadmap, "production");
    expect(others.map((item) => item.code)).toEqual(["energy", "companies", "management"]);
    expect(others.find((item) => item.code === "energy")).toMatchObject({ currentLevel: 3, nextLabel: "Energija 4", targetLevel: 4 });
    expect(others.find((item) => item.code === "companies")).toMatchObject({ currentLevel: 2, nextLabel: null, value: 9 });
    expect(others.find((item) => item.code === "management")).toMatchObject({ label: "Menadžment", currentLevel: 5, value: 6, nextLabel: null });
  });

  it("counts either raw-to-product pair as a finished first chain", () => {
    const withProducts = (codes: string[]) =>
      ({ ...profileAt(9, codes.map(() => 2)), companies: codes.map((itemCode, index) => ({ id: String(index), itemCode, aeLevel: 2 })) }) as PlayerProfile;

    const ironSteel = withProducts(["iron", "steel"]);
    const limestoneConcrete = withProducts(["limestone", "concrete"]);
    const ironOnly = withProducts(["iron"]);

    expect(buildTrainerGoals(ironSteel, advice).some((goal) => goal.id === "first-chain")).toBe(false);
    expect(buildTrainerGoals(limestoneConcrete, advice).some((goal) => goal.id === "first-chain")).toBe(false);
    expect(buildTrainerGoals(ironOnly, advice).find((goal) => goal.id === "first-chain")).toMatchObject({ progress: 0.5, complete: false });
    expect(buildAchievements(ironSteel).find((item) => item.id === "first-chain")?.earned).toBe(true);
  });

  it("opens the market goal at level 5 by default", () => {
    const marketGoal = buildTrainerGoals(profileAt(4, [1]), advice).find((goal) => goal.id === "market");
    expect(marketGoal).toMatchObject({ currentLabel: "Nivo 4 od 5" });
  });

  it("teaches only mechanics the game still has", () => {
    const lessons = buildLessons(profileAt(25, [6, 6, 6, 6, 6, 6]), advice);
    const ids = lessons.map((lesson) => lesson.id);
    expect(ids).toEqual(expect.arrayContaining(["self-work-energy", "employee-wage", "employee-happiness", "manager-job"]));
    expect(ids).not.toContain("temporary-deposit");
    const text = lessons.map((lesson) => [lesson.title, lesson.body, lesson.question, ...lesson.answers, lesson.explanation].join(" ")).join(" | ");
    expect(text).not.toMatch(/nivo 7|preduzet|nalazišt|Concrete će ti trebati/i);
  });

  it("orders the other skills with management last, reading its own value", () => {
    const profile = {
      companyLimit: 4,
      managementValue: 3,
      skills: { production: 2, energy: 1, companies: 2, management: 2 },
    } as unknown as PlayerProfile;
    const others = otherSkills(profile, undefined, [], "production");
    expect(others.map((item) => item.code)).toEqual(["energy", "companies", "management"]);
    expect(others.find((item) => item.code === "management")).toMatchObject({ value: 3, currentLevel: 2, label: "Menadžment" });
  });

  it("reads a skill's underlying game value from the rules when available", () => {
    const profile = {
      companyLimit: 6,
      skills: { production: 2, energy: 1, companies: 0, management: 0 },
      managementValue: 1,
    } as unknown as PlayerProfile;
    const rules = {
      skills: {
        production: { levels: { "2": { value: 36 } } },
        energy: { levels: {} },
        companies: { levels: {} },
      },
    } as unknown as import("../../api/warera/types").GameConfigResponse;
    const others = otherSkills(profile, rules, [], "energy");
    expect(others.find((item) => item.code === "production")).toMatchObject({ value: 36 });
  });
});
