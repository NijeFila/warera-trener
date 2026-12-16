import type { GameConfigResponse, MissionPeriod, MissionSetState } from "../api/warera/types";

export type LevelThreshold = {
  level: number;
  totalXp: number;
  totalSkillPoints: number;
};

// Total XP needed for each level, as shipped in the WarEra client (v0.28.6). Skill points stop at
// level 50; levels 51-70 give mastery points instead.
const TOTAL_XP_BY_LEVEL = [
  0, 100, 200, 300, 500, 700, 900, 1200, 1600, 2100, 2700, 3400, 4200, 5100, 6100, 7200, 8400, 9700, 11100,
  12600, 14200, 15900, 17700, 19600, 21600, 23600, 25600, 27600, 29600, 31600, 34100, 36600, 39100, 41600,
  44100, 46600, 49100, 51600, 54100, 56600, 59600, 62600, 65600, 68600, 71600, 74600, 77600, 80600, 83600,
  86600, 96600, 108600, 123000, 140300, 161000, 185900, 215800, 251600, 294600, 346200, 408100, 482400,
  571600, 678600, 807000, 961100, 1146000, 1367900, 1634100, 1953600,
] as const;

export const SKILL_POINT_MAX_LEVEL = 50;
export const MAX_LEVEL = TOTAL_XP_BY_LEVEL.length;

export const LEVEL_THRESHOLDS: LevelThreshold[] = TOTAL_XP_BY_LEVEL.map((totalXp, index) => ({
  level: index + 1,
  totalXp,
  totalSkillPoints: Math.min(index + 1, SKILL_POINT_MAX_LEVEL) * 4,
}));

export function levelAtXp(totalXp: number) {
  return LEVEL_THRESHOLDS.filter((row) => row.totalXp <= Math.max(0, totalXp)).at(-1)?.level ?? 1;
}

/** Each level past 50 gives one mastery point. */
export function masteryPointsAtLevel(level: number) {
  return Math.max(0, Math.min(level, MAX_LEVEL) - SKILL_POINT_MAX_LEVEL);
}

export type LevelEstimate = LevelThreshold & {
  date: Date;
  daysAway: number;
};

// The streak calendar is not in the game config. Its XP is the same every day; only money and
// cases grow with the streak.
export const DAILY_REWARD_XP = 10;

export type MissionPeriodXp = {
  period: MissionPeriod;
  missionCount: number;
  xpPerMission: number;
  finishBonusXp: number;
  totalXp: number;
};

export type XpSchedule = {
  dailyMissionXp: number;
  dailyRewardXp: number;
  /** Daily missions plus the claim calendar. */
  dailyTotalXp: number;
  weeklyMissionXp: number;
  monthlyMissionXp: number;
  startingMissionXp: number;
  periods: MissionPeriodXp[];
};

// The set bonus equals the combined XP of the set's missions, which gives the mission count.
function periodXp(rules: GameConfigResponse, period: MissionPeriod): MissionPeriodXp {
  const reward = rules.mission?.reward?.[period];
  const xpPerMission = reward?.xp ?? 0;
  const finishBonusXp = reward?.xpWhenFinished ?? 0;
  const missionCount = xpPerMission > 0 && finishBonusXp > 0 ? Math.round(finishBonusXp / xpPerMission) : 0;

  return {
    period,
    missionCount,
    xpPerMission,
    finishBonusXp,
    totalXp: missionCount * xpPerMission + finishBonusXp,
  };
}

export function xpScheduleFromRules(rules: GameConfigResponse): XpSchedule {
  const periods: MissionPeriodXp[] = (["daily", "weekly", "monthly", "starting"] as const).map((period) =>
    periodXp(rules, period),
  );
  const byPeriod = (period: MissionPeriod) => periods.find((row) => row.period === period)?.totalXp ?? 0;

  const dailyMissionXp = byPeriod("daily");
  const dailyRewardXp = rules.user.dailyCalendar?.rewards?.[0]?.xp ?? DAILY_REWARD_XP;

  return {
    dailyMissionXp,
    dailyRewardXp,
    dailyTotalXp: dailyMissionXp + dailyRewardXp,
    weeklyMissionXp: byPeriod("weekly"),
    monthlyMissionXp: byPeriod("monthly"),
    startingMissionXp: byPeriod("starting"),
    periods,
  };
}

export type ClaimedToday = {
  dailyMissions: boolean;
  dailyReward: boolean;
  weekly: boolean;
  monthly: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function periodStart(period: MissionPeriod, now: Date) {
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (period === "daily") return day;
  if (period === "weekly") return day - ((now.getUTCDay() + 6) % 7) * DAY_MS;
  if (period === "monthly") return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  return 0;
}

/**
 * Reads which set rewards a public profile has already claimed in the current period: the set was
 * generated in this period and its reward was taken after that.
 */
export function claimedFromProfile(
  missionSets: MissionSetState,
  lastDailyRewardClaimedAt: string | null,
  now = new Date(),
): ClaimedToday {
  const claimedThisPeriod = (period: MissionPeriod) => {
    const claimed = Date.parse(missionSets.claimedAt[period] ?? "");
    const generated = Date.parse(missionSets.generatedAt[period] ?? "");
    if (Number.isNaN(claimed) || Number.isNaN(generated)) return false;
    return generated >= periodStart(period, now) && claimed >= generated;
  };
  const rewardClaimed = Date.parse(lastDailyRewardClaimedAt ?? "");

  return {
    dailyMissions: claimedThisPeriod("daily"),
    dailyReward: !Number.isNaN(rewardClaimed) && rewardClaimed >= periodStart("daily", now),
    weekly: claimedThisPeriod("weekly"),
    monthly: claimedThisPeriod("monthly"),
  };
}

type EstimateOptions = {
  totalXp: number;
  currentLevel: number;
  today?: Date;
  /** XP still to earn today; defaults to a full day. */
  todayDailyXp?: number;
  dailyXp: number;
  weeklyXp: number;
  monthlyXp?: number;
  /** The current week's or month's set reward is already claimed. */
  weeklyClaimed: boolean;
  monthlyClaimed?: boolean;
};

function startOfLocalDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function addDays(value: Date, days: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + days);
  return result;
}

function daysInMonth(value: Date) {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
}

/**
 * Projects the date of each level ahead. Weekly and monthly XP is earned at an even daily rate,
 * except for the rest of a period whose set reward is already claimed.
 */
export function estimateLevelDates({
  totalXp,
  currentLevel,
  today = new Date(),
  todayDailyXp,
  dailyXp,
  weeklyXp,
  monthlyXp = 0,
  weeklyClaimed,
  monthlyClaimed = false,
}: EstimateOptions): LevelEstimate[] {
  const pending = LEVEL_THRESHOLDS.filter((row) => row.level > currentLevel && row.totalXp > totalXp);
  if (pending.length === 0 || dailyXp + weeklyXp + monthlyXp <= 0) return [];

  const start = startOfLocalDay(today);
  const daysToMonday = (8 - start.getDay()) % 7 || 7;
  const estimates: LevelEstimate[] = [];
  let projectedXp = totalXp;
  let nextIndex = 0;

  for (let dayOffset = 0; nextIndex < pending.length && dayOffset < 3650; dayOffset += 1) {
    const date = addDays(start, dayOffset);
    const inCurrentWeek = dayOffset < daysToMonday;
    const inCurrentMonth = date.getMonth() === start.getMonth() && date.getFullYear() === start.getFullYear();

    projectedXp += dayOffset === 0 ? (todayDailyXp ?? dailyXp) : dailyXp;
    if (!(inCurrentWeek && weeklyClaimed)) projectedXp += weeklyXp / 7;
    if (!(inCurrentMonth && monthlyClaimed)) projectedXp += monthlyXp / daysInMonth(date);

    while (nextIndex < pending.length && projectedXp >= pending[nextIndex].totalXp) {
      estimates.push({ ...pending[nextIndex], date, daysAway: dayOffset });
      nextIndex += 1;
    }
  }

  return estimates;
}
