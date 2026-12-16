import { describe, expect, it } from "vitest";
import type { GameConfigResponse } from "../api/warera/types";
import {
  claimedFromProfile,
  estimateLevelDates,
  LEVEL_THRESHOLDS,
  levelAtXp,
  masteryPointsAtLevel,
  MAX_LEVEL,
  xpScheduleFromRules,
} from "./levelEstimator";

const liveRules = {
  user: { dailyXp: 100, xpPerAction: 10, dailyReward: { xp: 50, money: 10, case1: 1 } },
  mission: {
    reward: {
      daily: { xp: 10, xpWhenFinished: 100, cases: 1, money: 25 },
      weekly: { xp: 50, xpWhenFinished: 500, cases: 3, money: 80 },
      monthly: { xp: 100, xpWhenFinished: 1000, cases: 5, money: 50 },
      starting: { xp: 50, xpWhenFinished: 500, cases: 5, money: 50 },
    },
  },
} as GameConfigResponse;

describe("level estimator", () => {
  it("splits the live XP rules into mission and daily reward income", () => {
    const schedule = xpScheduleFromRules(liveRules);

    expect(schedule).toMatchObject({
      dailyMissionXp: 200,
      dailyRewardXp: 10,
      dailyTotalXp: 210,
      weeklyMissionXp: 1000,
      monthlyMissionXp: 2000,
      startingMissionXp: 1000,
    });
  });

  it("recovers the mission count per period from the completion bonus", () => {
    const schedule = xpScheduleFromRules(liveRules);

    expect(schedule.periods).toEqual([
      { period: "daily", missionCount: 10, xpPerMission: 10, finishBonusXp: 100, totalXp: 200 },
      { period: "weekly", missionCount: 10, xpPerMission: 50, finishBonusXp: 500, totalXp: 1000 },
      { period: "monthly", missionCount: 10, xpPerMission: 100, finishBonusXp: 1000, totalXp: 2000 },
      { period: "starting", missionCount: 10, xpPerMission: 50, finishBonusXp: 500, totalXp: 1000 },
    ]);
  });

  it("leaves out periods the config does not publish", () => {
    const schedule = xpScheduleFromRules({
      user: { dailyXp: 100, marketMinLevel: 7 },
      mission: { reward: { daily: { xp: 10, xpWhenFinished: 100 } } },
    } as GameConfigResponse);

    expect(schedule.monthlyMissionXp).toBe(0);
    expect(schedule.weeklyMissionXp).toBe(0);
    expect(schedule.dailyTotalXp).toBe(210);
  });

  it("ignores the legacy work XP fields, because working pays no XP", () => {
    const schedule = xpScheduleFromRules(liveRules);
    const withoutWorkFields = xpScheduleFromRules({
      ...liveRules,
      user: { ...liveRules.user, dailyXp: 0, xpPerAction: 0 },
    } as GameConfigResponse);

    expect(withoutWorkFields.dailyTotalXp).toBe(schedule.dailyTotalXp);
  });

  it("matches the level table the WarEra client ships, mastery levels included", () => {
    expect(LEVEL_THRESHOLDS.find((row) => row.level === 7)).toMatchObject({ totalXp: 900, totalSkillPoints: 28 });
    expect(LEVEL_THRESHOLDS.find((row) => row.level === 27)).toMatchObject({ totalXp: 25600, totalSkillPoints: 108 });
    expect(LEVEL_THRESHOLDS.find((row) => row.level === 50)).toMatchObject({ totalXp: 86600, totalSkillPoints: 200 });
    expect(LEVEL_THRESHOLDS.find((row) => row.level === 54)).toMatchObject({ totalXp: 140300, totalSkillPoints: 200 });
    expect(LEVEL_THRESHOLDS.find((row) => row.level === 70)).toMatchObject({ totalXp: 1953600, totalSkillPoints: 200 });
    expect(MAX_LEVEL).toBe(70);
  });

  it("places live profiles on the right level", () => {
    expect(levelAtXp(13080)).toBe(20);
    expect(levelAtXp(150335)).toBe(54);
    expect(levelAtXp(5_000_000)).toBe(70);
  });

  it("gives one mastery point per level past 50", () => {
    expect(masteryPointsAtLevel(49)).toBe(0);
    expect(masteryPointsAtLevel(54)).toBe(4);
    expect(masteryPointsAtLevel(70)).toBe(20);
  });

  it("projects a steady daily rate when nothing is claimed yet", () => {
    const estimates = estimateLevelDates({
      totalXp: 13080,
      currentLevel: 20,
      today: new Date(2026, 11, 16),
      dailyXp: 210,
      weeklyXp: 700,
      monthlyXp: 0,
      weeklyClaimed: false,
    });

    // 1,120 XP to level 21 at 310 XP a day.
    expect(estimates[0]).toMatchObject({ level: 21, daysAway: 3 });
  });

  it("adds no weekly XP for the rest of a week whose set is claimed", () => {
    const base = { totalXp: 13080, currentLevel: 20, today: new Date(2026, 11, 16), dailyXp: 210, weeklyXp: 700 };
    const open = estimateLevelDates({ ...base, weeklyClaimed: false });
    const claimed = estimateLevelDates({ ...base, weeklyClaimed: true });

    expect(claimed[0]!.daysAway).toBeGreaterThan(open[0]!.daysAway);
    // Wednesday to Sunday at 210 a day, then 310 a day from Monday.
    expect(claimed[0]).toMatchObject({ level: 21, daysAway: 5 });
  });

  it("uses what is left of today when given", () => {
    const estimates = estimateLevelDates({
      totalXp: 14000,
      currentLevel: 20,
      today: new Date(2026, 11, 16),
      todayDailyXp: 200,
      dailyXp: 210,
      weeklyXp: 0,
      weeklyClaimed: true,
    });

    expect(estimates[0]).toMatchObject({ level: 21, daysAway: 0 });
  });

  it("stops at level 70", () => {
    expect(estimateLevelDates({ totalXp: 1953600, currentLevel: 70, dailyXp: 210, weeklyXp: 700, weeklyClaimed: false })).toEqual([]);
  });
});

describe("claimedFromProfile", () => {
  const now = new Date("2026-12-16T15:00:00.000Z");

  it("reads claimed sets of the current periods", () => {
    const claimed = claimedFromProfile(
      {
        claimedAt: { daily: "2026-12-16T13:44:23.662Z", weekly: "2026-12-14T19:33:56.868Z", monthly: "2026-12-13T11:20:40.130Z" },
        generatedAt: { daily: "2026-12-16T00:00:51.014Z", weekly: "2026-12-14T00:00:18.240Z", monthly: "2026-12-01T00:00:18.888Z" },
      },
      "2026-12-16T00:01:01.298Z",
      now,
    );

    expect(claimed).toEqual({ dailyMissions: true, dailyReward: true, weekly: true, monthly: true });
  });

  it("does not count a set that was never finished", () => {
    const claimed = claimedFromProfile(
      {
        claimedAt: { starting: "2026-11-26T05:46:33.027Z" },
        generatedAt: { daily: "2026-12-16T00:01:05.813Z", weekly: "2026-12-14T00:00:33.860Z", monthly: "2026-12-01T00:00:33.847Z" },
      },
      "2026-12-16T06:12:43.122Z",
      now,
    );

    expect(claimed).toEqual({ dailyMissions: false, dailyReward: true, weekly: false, monthly: false });
  });

  it("does not count last week's claim in a new week", () => {
    const claimed = claimedFromProfile(
      {
        claimedAt: { weekly: "2026-12-10T10:00:00.000Z", daily: "2026-12-15T10:00:00.000Z" },
        generatedAt: { weekly: "2026-12-07T00:00:00.000Z", daily: "2026-12-15T00:00:00.000Z" },
      },
      "2026-12-15T09:00:00.000Z",
      now,
    );

    expect(claimed).toEqual({ dailyMissions: false, dailyReward: false, weekly: false, monthly: false });
  });
});
