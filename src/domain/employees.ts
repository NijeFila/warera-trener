import type { GameConfigResponse, PlayerCompany, PlayerProfile } from "../api/warera/types";

// Employee rules from the WarEra client (v0.28.6). The public game config does not include them.
/** Energy for one hand of three candidates; hiring one of them is free. */
export const EMPLOYEE_RECRUIT_ENERGY = 10;
export const EMPLOYEE_TRAIN_ENERGY = 10;
export const EMPLOYEE_NEUTRAL_HAPPINESS = 50;
export const EMPLOYEE_QUIT_HAPPINESS = 30;
export const EMPLOYEE_EVENT_DEFAULT_HOURS = 36;
export const RESPONSIBILITY_HAPPINESS_PER_POINT = 3;
export const EMPLOYEE_MAX_SPECIALIZATION_PERCENT = 20;
export const CORE_REGION_BONUS_PERCENT = 5;
export const MANAGEMENT_BONUS_PERCENT_PER_POINT = 2;
/** An employee makes their Production stat divided by this, in PP, every hour. */
export const EMPLOYEE_OUTPUT_DIVISOR = 4;

/** Happiness employees lose to income tax (the rate of the country holding the region): tax² / 60. */
export function taxHappinessCost(incomeTaxPercent: number) {
  return Math.round(((incomeTaxPercent * incomeTaxPercent) / 60) * 100) / 100;
}

// Break rooms pay off late: at base an employee costs about what they make, so the plan raises a
// break room only once the company's automation reaches this level.
export const BREAK_ROOM_AUTOMATION_THRESHOLD: Record<number, number> = { 2: 4, 3: 6 };

export function employeeSlots(breakRoomLevel: number, rules: GameConfigResponse): number {
  return rules.upgradesConfig.breakRoom?.levels[String(breakRoomLevel)]?.stats.maxWorkers ?? breakRoomLevel;
}

export interface EmployeeOutlook {
  totalSlots: number;
  companiesAbroad: PlayerCompany[];
  abroadWithFreeMove: number;
  /** Companies whose home status cannot be told (no citizenship, unknown region). */
  companiesWithUnknownHome: number;
  /** Income tax employees pay, by the country holding their company's region. */
  taxes: Array<{ countryName: string | null; incomeTaxPercent: number; happinessCost: number; companyCount: number }>;
  managementBonusPercent: number;
  nextBreakRoom: { companyId: string; companyName: string; toLevel: number; steelCost: number } | null;
}

function taxesByCountry(companies: PlayerCompany[]): EmployeeOutlook["taxes"] {
  const byCountry = new Map<string, EmployeeOutlook["taxes"][number]>();
  for (const company of companies) {
    if (company.incomeTaxPercent === null) continue;
    const key = company.regionCountryId ?? company.regionCountryName ?? "unknown";
    const entry = byCountry.get(key) ?? {
      countryName: company.regionCountryName,
      incomeTaxPercent: company.incomeTaxPercent,
      happinessCost: taxHappinessCost(company.incomeTaxPercent),
      companyCount: 0,
    };
    entry.companyCount += 1;
    byCountry.set(key, entry);
  }
  return [...byCountry.values()].sort((left, right) => right.companyCount - left.companyCount);
}

export function employeeOutlook(profile: PlayerProfile, rules: GameConfigResponse): EmployeeOutlook {
  const companies = profile.companies.filter((company) => !company.disabledAt);
  const companiesAbroad = companies.filter((company) => company.isHomeCoreRegion === false);
  const levels = rules.upgradesConfig.breakRoom?.levels ?? {};

  let nextBreakRoom: EmployeeOutlook["nextBreakRoom"] = null;
  for (const company of companies) {
    const next = levels[String(company.breakRoomLevel + 1)];
    if (!next) continue;
    if (company.aeLevel < (BREAK_ROOM_AUTOMATION_THRESHOLD[next.level] ?? 0)) continue;
    if (!nextBreakRoom || company.breakRoomLevel + 1 < nextBreakRoom.toLevel) {
      nextBreakRoom = { companyId: company.id, companyName: company.name, toLevel: next.level, steelCost: next.steelCost };
    }
  }

  return {
    totalSlots: companies.reduce((sum, company) => sum + employeeSlots(company.breakRoomLevel, rules), 0),
    companiesAbroad,
    abroadWithFreeMove: companiesAbroad.filter((company) => company.freeMoves > 0).length,
    companiesWithUnknownHome: companies.filter((company) => company.isHomeCoreRegion === null).length,
    taxes: taxesByCountry(companies),
    managementBonusPercent: profile.managementValue * MANAGEMENT_BONUS_PERCENT_PER_POINT,
    nextBreakRoom,
  };
}

/** An employee's day before bonuses, at a wage expectation of 1.0 (employees range 0.7-1.3). */
export function employeeBaseDay(productionStat: number, ppMoneyValue: number) {
  const ppPerDay = (productionStat / EMPLOYEE_OUTPUT_DIVISOR) * 24;
  return { ppPerDay, wagePerDay: ppPerDay * ppMoneyValue };
}
