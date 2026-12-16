import type { GameConfigResponse, GameDatesResponse, PlayerCompany, PlayerProfile, PriceMap } from "../../api/warera/types";
import { companyLabel, companyNoun, itemLabel } from "../../shared/format";
import { companyChainRole, type CompanyChainRole } from "./companyChainRole";
import { claimedFromProfile, xpScheduleFromRules } from "../levelEstimator";
import { BREAK_ROOM_AUTOMATION_THRESHOLD, employeeSlots, EMPLOYEE_RECRUIT_ENERGY } from "../employees";
import { calculateSelfWork, DEFAULT_ENERGY_COST_PER_ACTION, type SelfWorkEstimate } from "../selfWork";
import { selfWorkSkillBalance, type SkillBalance } from "../skillBalance";
import { unlockLevel } from "../unlocks";

export type SkillCode = "production" | "energy" | "companies";

export interface SkillTarget {
  code: SkillCode;
  level: number;
}

export interface SkillRoadmapStep extends SkillTarget {
  label: string;
  status: "done" | "current" | "upcoming";
}

export interface BuildMilestone {
  label: string;
  status: "done" | "current" | "upcoming";
}

export interface PathStep {
  label: string;
  status: "done" | "current" | "upcoming";
}

export interface InvestmentPlan {
  kind: "build" | "upgrade";
  label: string;
  itemCode: "concrete" | "steel";
  quantity: number;
  estimatedCost: number | null;
  affordableNow: boolean;
  moneyShortfall: number | null;
  priority: number;
  reason: string;
  /** Adds an employee slot rather than production capacity; never stands in for the company plan. */
  isBreakRoom?: boolean;
}

export interface MissionSignal {
  headline: string;
  body: string;
  urgency: "high" | "medium";
}

export interface ProgressSignal {
  label: string;
  status: "done" | "current" | "upcoming";
  body: string;
}

export interface ChecklistStep {
  label: string;
  status: "done" | "current" | "upcoming";
  body: string;
}

export interface ResourceFlowRow {
  itemCode: string;
  label: string;
  producedPerDay: number;
  usedPerDay: number;
  netPerDay: number;
  sufficiencyPercent: number | null;
  status: "bottleneck" | "balanced" | "surplus";
}

export interface CompanyEconomyRow {
  companyId: string;
  companyName: string;
  itemCode: string;
  dailyOutput: number;
  outputValuePerDay: number | null;
  inputCostPerDay: number | null;
  netValuePerDay: number | null;
  marginPercent: number | null;
  rank: number;
  role: CompanyChainRole;
}

export interface ImprovementTip {
  title: string;
  body: string;
  severity: "high" | "medium" | "low";
}

export interface EconomyAssumption {
  label: string;
  formula: string;
  note: string;
}

export interface EconomySummary {
  sellableValuePerDay: number | null;
  internalUseValuePerDay: number | null;
  marketInputShortfallValuePerDay: number | null;
  grossProductionValuePerDay: number | null;
  topEarnerCompanyId: string | null;
  topEarnerLabel: string | null;
  /** A day of self-work at full energy use, priced at the PP money value. */
  selfWorkValuePerDay: number | null;
  /** What purchases are planned against: market surplus plus self-work. */
  planningIncomePerDay: number | null;
  estimated: boolean;
}

type EcoStageKey =
  | "first-company-ae3"
  | "second-company-ae3"
  | "first-three-ae4"
  | "first-six-ae4"
  | "first-six-ae5"
  | "first-ten-built"
  | "first-ten-ae6"

export interface MissionBoardCard {
  label: string;
  value: string;
  status: "done" | "current" | "upcoming";
  body: string;
}

export interface MissionBoard {
  headline: string;
  body: string;
  sourceNote: string;
  cards: MissionBoardCard[];
}

export interface TrainerAdvice {
  headline: string;
  summary: string;
  rationale: string;
  recommendationType: "build" | "upgrade" | "skill" | "storage" | "steady";
  /** For a skill headline: rebalance with the free reset, or spend a pile of unspent points. */
  skillMove: "reset" | "spend" | null;
  nextSkill: SkillTarget;
  nextSkillLabel: string;
  nextSkillReason: string;
  skillRoadmap: SkillRoadmapStep[];
  nextCompanyType: string;
  companyGoalText: string;
  companyMilestones: BuildMilestone[];
  warPath: PathStep[];
  ecoPath: PathStep[];
  warnings: string[];
  quickRules: string[];
  nextInvestment: InvestmentPlan | null;
  investmentReason: string | null;
  alternativeInvestments: InvestmentPlan[];
  missionSignal: MissionSignal;
  missionPriorityMode: boolean;
  missionBoard: MissionBoard;
  progressSignals: ProgressSignal[];
  setupWarnings: string[];
  contextualWarnings: string[];
  skillWarning: string | null;
  skillSavingTip: string | null;
  earlyChecklist: ChecklistStep[];
  resourceFlow: ResourceFlowRow[];
  companyEconomics: CompanyEconomyRow[];
  economySummary: EconomySummary;
  improvementTips: ImprovementTip[];
  followUp: { label: string; reason: string } | null;
  economyAssumptions: EconomyAssumption[];
  selfWork: SelfWorkEstimate | null;
  skillBalance: SkillBalance | null;
  unlocks: { market: number; managerJob: number; fightSkills: number };
}

export interface TrainerAdviceExtras {
  /** `gameStat.getPpMoneyValue`; without it self-work stays in PP and out of money figures. */
  ppMoneyValue?: number | null;
}

// Self-work is energy x production, and per skill point the two pay back the same (each level is
// +10% at the starting values), so they alternate. Energy goes first because hiring and training
// spend it too.
const SKILL_SEQUENCE: SkillTarget[] = [
  { code: "energy", level: 1 },
  { code: "production", level: 1 },
  { code: "energy", level: 2 },
  { code: "production", level: 2 },
  { code: "energy", level: 3 },
  { code: "production", level: 3 },
  { code: "energy", level: 4 },
  { code: "production", level: 4 },
  { code: "energy", level: 5 },
  { code: "production", level: 5 },
  { code: "energy", level: 6 },
  { code: "production", level: 6 },
  { code: "energy", level: 7 },
  { code: "production", level: 7 },
];

const EXTENDED_SKILL_SEQUENCE: SkillTarget[] = [
  ...SKILL_SEQUENCE,
  { code: "energy", level: 8 },
  { code: "production", level: 8 },
  { code: "energy", level: 9 },
  { code: "production", level: 9 },
];

const MAX_ECONOMY_SKILL_LEVEL = 10;
const FULL_ECO_COMPANY_CAP = 12;

// The WarEra tutorial starts with iron, then steel: steel pays for every automation and break room
// upgrade, so that pair runs before the market opens. Limestone and concrete follow, since concrete
// builds every further company.
const FIRST_COMPANY_ORDER = ["iron", "steel", "limestone", "concrete"];

const QUICK_RULES = [
  "Energiju troši na samostalni rad u svojoj firmi. Puna energija je izgubljena proizvodnja.",
  "Skill poene ne čuvaj: energija i proizvodnja odmah dižu samostalni rad.",
  "Ako imaš para za novu kompaniju, pravi je odmah.",
  "Popuni mesto za zaposlenog u svakoj firmi i drži firme u matičnoj regiji svoje države.",
  "Ne menjaj proizvod firme bez razloga: zaposleni gube specijalizaciju, do +20%.",
  "Bullets i food rano prodaj za keš, šteta ti je premala da ih čuvaš.",
  "Čelik i beton nemoj da prodaješ rano: čelik plaća unapređenja, beton nove firme.",
  "Zelenu i plavu opremu iz kutija rastavi, ljubičastu i jaču prodaj odmah.",
  "Na startu rat služi za misije i učenje, ne za trošenje ozbiljnog novca.",
];

// Level bands come from a day-by-day simulation of a new account: the low end is an active player,
// the high end one doing about half the missions. With self-work, an active account finishes all 12
// companies at automation 7 around level 35.
const LEVEL_20_ECO_PLAN: Array<{ key: EcoStageKey; typicalLevelBand: string; label: string }> = [
  { key: "first-company-ae3", typicalLevelBand: "tipično oko Lv 4-6", label: "Prva firma na automatizaciju 3" },
  { key: "second-company-ae3", typicalLevelBand: "tipično oko Lv 6-8", label: "Druga firma na automatizaciju 3" },
  { key: "first-three-ae4", typicalLevelBand: "tipično oko Lv 9-13", label: "Treća firma i prve 3 firme na automatizaciju 4" },
  { key: "first-six-ae4", typicalLevelBand: "tipično oko Lv 12-18", label: "Kompanije 4-6 i ceo prvi blok na automatizaciju 4" },
  { key: "first-six-ae5", typicalLevelBand: "tipično oko Lv 14-21", label: "Prvih 6 firmi na automatizaciju 5" },
  { key: "first-ten-built", typicalLevelBand: "tipično oko Lv 18-23", label: "Širenje do 10 firmi" },
  { key: "first-ten-ae6", typicalLevelBand: "tipično oko Lv 20-29", label: "Prvih 10 firmi na automatizaciju 6" },
];

export function labelSkill(code: SkillCode) {
  switch (code) {
    case "production":
      return "Proizvodnja";
    case "energy":
      return "Energija";
    case "companies":
      return "Broj kompanija";
  }
}

function isSkillReached(profile: PlayerProfile, target: SkillTarget) {
  return profile.skills[target.code] >= target.level;
}

function nextOpenEconomySkill(profile: PlayerProfile): SkillTarget | null {
  const candidates: SkillCode[] = ["production", "energy", "companies"];
  const nextCode = candidates.find((code) => profile.skills[code] < MAX_ECONOMY_SKILL_LEVEL);
  return nextCode ? { code: nextCode, level: profile.skills[nextCode] + 1 } : null;
}

function companySkillUnlockLevel(rules: GameConfigResponse, level: number) {
  return rules.skills.companies.levels[String(level)]?.unlockAtLevel ?? 0;
}

function nextSkillTarget(profile: PlayerProfile, rules: GameConfigResponse): { target: SkillTarget; reason: string } {
  if (profile.companies.length >= profile.companyLimit) {
    if (profile.skills.companies >= MAX_ECONOMY_SKILL_LEVEL) {
      const nextOpenSkill = nextOpenEconomySkill(profile);
      if (nextOpenSkill) {
        return {
          target: nextOpenSkill,
          reason:
            "Broj kompanija ti je već na maksimumu. Sledeći poen uloži u neku ekonomsku veštinu koju još možeš da podigneš.",
        };
      }

      return {
        target: { code: "companies", level: MAX_ECONOMY_SKILL_LEVEL },
        reason: "Ekonomske veštine su već na maksimumu. Sledeći poen više nije deo početnog eko plana.",
      };
    }

    const nextCompaniesLevel = profile.skills.companies + 1;
    const unlockAtLevel = companySkillUnlockLevel(rules, nextCompaniesLevel);
    if (profile.level >= unlockAtLevel) {
      return {
        target: { code: "companies", level: nextCompaniesLevel },
        reason: "Popunio si trenutni broj mesta za kompanije, zato sledeći poen ide u veštinu za broj kompanija.",
      };
    }
  }

  const plannedSequence = EXTENDED_SKILL_SEQUENCE;

  for (const target of plannedSequence) {
    if (!isSkillReached(profile, target)) {
      return {
        target,
        reason: "Prati početni redosled poena dok ne otključaš sledeće mesto za kompaniju.",
      };
    }
  }

  return {
    target: nextOpenEconomySkill(profile) ?? { code: "companies", level: MAX_ECONOMY_SKILL_LEVEL },
    reason: "Početni raspored veština je završen, sledeći poen obično ide u dalje širenje kompanija.",
  };
}

function hasActionableSkillTarget(profile: PlayerProfile, target: SkillTarget) {
  return profile.skills[target.code] < target.level;
}

function buildSkillRoadmap(profile: PlayerProfile, current: SkillTarget): SkillRoadmapStep[] {
  const plannedSequence = EXTENDED_SKILL_SEQUENCE;

  return plannedSequence.map((target) => ({
    ...target,
    label: `${labelSkill(target.code)} ${target.level}`,
    status: isSkillReached(profile, target)
      ? "done"
      : target.code === current.code && target.level === current.level
        ? "current"
        : "upcoming",
  }));
}

function nextCompanyType(profile: PlayerProfile, rules: GameConfigResponse) {
  const owned = new Set(profile.companies.map((company) => company.itemCode));

  // A product company without its own input source comes first: that input is the missing half
  // of a chain the player already started.
  for (const company of profile.companies) {
    for (const input of Object.keys(rules.items[company.itemCode]?.productionNeeds ?? {})) {
      if (!owned.has(input)) return itemLabel(input);
    }
  }

  const next = FIRST_COMPANY_ORDER.find((itemCode) => !owned.has(itemCode));
  return next ? itemLabel(next) : "čelik ili beton";
}

function companyCountAtLeast(companies: PlayerCompany[], targetAe: number) {
  return companies.filter((company) => company.aeLevel >= targetAe).length;
}

function companyMissingLevel(companies: PlayerCompany[], targetCount: number, targetAe: number) {
  if (companyCountAtLeast(companies, targetAe) >= targetCount) {
    return null;
  }

  let weakestIndex: number | null = null;
  for (let index = 0; index < companies.length; index += 1) {
    const company = companies[index];
    if (company.aeLevel >= targetAe) {
      continue;
    }
    if (weakestIndex === null || company.aeLevel < companies[weakestIndex].aeLevel) {
      weakestIndex = index;
    }
  }

  return weakestIndex;
}

function allCompaniesAtLeast(companies: PlayerCompany[], count: number, targetAe: number) {
  return companies.length >= count && companyCountAtLeast(companies, targetAe) >= count;
}

export function isBeginnerPlanComplete(profile: PlayerProfile) {
  return allCompaniesAtLeast(profile.companies, FULL_ECO_COMPANY_CAP, 7);
}

export function activeCompanies(profile: PlayerProfile) {
  const companiesEnabledByWarEra = profile.companies.filter((company) => !company.disabledAt);
  if (companiesEnabledByWarEra.length < profile.companies.length) {
    return companiesEnabledByWarEra;
  }

  if (profile.companyLimit <= 0 || profile.companies.length <= profile.companyLimit) {
    return profile.companies;
  }

  return [...profile.companies]
    .sort((left, right) => right.aeLevel - left.aeLevel)
    .slice(0, profile.companyLimit);
}

function companyNameAt(companies: PlayerCompany[], index: number) {
  const company = companies[index];
  if (!company) {
    return `Kompanija ${index + 1}`;
  }

  return `"${companyLabel(company.name, index)}"`;
}

function isEcoStageComplete(companies: PlayerCompany[], stage: EcoStageKey) {
  switch (stage) {
    case "first-company-ae3":
      return allCompaniesAtLeast(companies, 1, 3);
    case "second-company-ae3":
      return allCompaniesAtLeast(companies, 2, 3);
    case "first-three-ae4":
      return allCompaniesAtLeast(companies, 3, 4);
    case "first-six-ae4":
      return allCompaniesAtLeast(companies, 6, 4);
    case "first-six-ae5":
      return allCompaniesAtLeast(companies, 6, 5);
    case "first-ten-built":
      return companies.length >= 10;
    case "first-ten-ae6":
      return allCompaniesAtLeast(companies, 10, 6);
  }
}

function currentEcoStageIndex(companies: PlayerCompany[]) {
  const currentIndex = LEVEL_20_ECO_PLAN.findIndex((stage) => !isEcoStageComplete(companies, stage.key));
  return currentIndex === -1 ? LEVEL_20_ECO_PLAN.length : currentIndex;
}

function currentEcoStage(companies: PlayerCompany[]) {
  return LEVEL_20_ECO_PLAN[currentEcoStageIndex(companies)] ?? null;
}

function toPathSteps(labels: string[], currentIndex: number) {
  return labels.map((label, index) => ({
    label,
    status: index < currentIndex ? ("done" as const) : index === currentIndex ? ("current" as const) : ("upcoming" as const),
  }));
}

function buildCompanyMilestones(companies: PlayerCompany[]): BuildMilestone[] {
  return toPathSteps(LEVEL_20_ECO_PLAN.map((stage) => stage.label), currentEcoStageIndex(companies));
}

function buildWarPath(companies: PlayerCompany[]) {
  const currentIndex = !allCompaniesAtLeast(companies, 6, 5) ? 0 : !allCompaniesAtLeast(companies, 6, 6) ? 1 : 2;
  return toPathSteps(
    [
      "Prvo završi kompanije 1-6 do automatizacije 5",
      "Ako ideš u rat, digni kompanije 1-6 do automatizacije 6",
      "Odavde možeš da prestaneš sa širenjem firmi i pređeš na rat",
    ],
    currentIndex,
  );
}

function buildEcoPath(companies: PlayerCompany[]) {
  return toPathSteps(
    [
      "Osnovni blok: zatvori 6 firmi do automatizacije 5",
      "Posle toga širi se do 10 firmi i otključaj novo mesto kada popuniš postojeća",
      "Zatvori 10 firmi na automatizaciji 6",
      "Posle toga izgradi kompanije 11 i 12",
      "Zatim diži ceo blok ka automatizaciji 7",
      "Sa 12 firmi na automatizaciji 7 ovaj plan je završen",
    ],
    !allCompaniesAtLeast(companies, 6, 5)
      ? 0
      : companies.length < 10
        ? 1
        : !allCompaniesAtLeast(companies, 10, 6)
          ? 2
          : companies.length < 12
            ? 3
            : !allCompaniesAtLeast(companies, 12, 7)
              ? 4
              : 5,
  );
}

function estimateBuildCost(companyCount: number, prices: PriceMap, rules: GameConfigResponse) {
  const concretePrice = prices.concrete;
  if (concretePrice === undefined) {
    return null;
  }

  const concreteNeeded = rules.company.constructionCostIncreasePerCompany * (companyCount + 1);
  return {
    itemCode: "concrete" as const,
    quantity: concreteNeeded,
    estimatedCost: concreteNeeded * concretePrice,
  };
}

function estimateUpgradeCost(company: PlayerCompany, targetAe: number, prices: PriceMap, rules: GameConfigResponse) {
  const steelPrice = prices.steel;
  if (steelPrice === undefined) {
    return null;
  }

  let steelNeeded = 0;
  for (let level = company.aeLevel + 1; level <= targetAe; level += 1) {
    const upgrade = rules.upgradesConfig.automatedEngine.levels[String(level)];
    if (!upgrade) {
      return null;
    }
    steelNeeded += upgrade.steelCost;
  }

  return {
    itemCode: "steel" as const,
    quantity: steelNeeded,
    estimatedCost: steelNeeded * steelPrice,
  };
}

function estimateBreakRoomCost(company: PlayerCompany, prices: PriceMap, rules: GameConfigResponse) {
  const next = rules.upgradesConfig.breakRoom?.levels[String(company.breakRoomLevel + 1)];
  if (!next) return null;
  const steelPrice = prices.steel;
  return {
    itemCode: "steel" as const,
    quantity: next.steelCost,
    estimatedCost: steelPrice === undefined ? null : next.steelCost * steelPrice,
  };
}

function finalizeInvestment(
  profile: PlayerProfile,
  base:
    | {
        kind: "build" | "upgrade";
        label: string;
        itemCode: "concrete" | "steel";
        quantity: number;
        estimatedCost: number | null;
        priority: number;
        reason: string;
      }
    | null,
): InvestmentPlan | null {
  if (!base) {
    return null;
  }

  const affordableNow = base.estimatedCost !== null && profile.money >= base.estimatedCost;
  const moneyShortfall = base.estimatedCost === null ? null : Math.max(0, base.estimatedCost - profile.money);

  return {
    ...base,
    affordableNow,
    moneyShortfall,
  };
}

function buildInvestment(
  profile: PlayerProfile,
  kind: "build" | "upgrade",
  label: string,
  reason: string,
  priority: number,
  estimate: { itemCode: "concrete" | "steel"; quantity: number; estimatedCost: number | null } | null,
  isBreakRoom = false,
) {
  const plan = finalizeInvestment(profile, {
    kind,
    label,
    reason,
    priority,
    ...(estimate ?? { itemCode: kind === "build" ? ("concrete" as const) : ("steel" as const), quantity: 0, estimatedCost: null }),
  });
  return plan && isBreakRoom ? { ...plan, isBreakRoom: true } : plan;
}

function rankInvestments(profile: PlayerProfile, prices: PriceMap, rules: GameConfigResponse, nextType: string): InvestmentPlan[] {
  const companies = profile.companies;
  const options: InvestmentPlan[] = [];
  const push = (plan: InvestmentPlan | null) => {
    if (plan) options.push(plan);
  };

  if ((companies[0]?.aeLevel ?? 0) < 3 && companies[0]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Podigni ${companyNameAt(companies, 0)} do automatizacije 3`,
        "Prvu firmu prvo dovedi do automatizacije 3. Ispod toga proizvodi premalo da bi lepo pokrenula nalog.",
        10,
        estimateUpgradeCost(companies[0], 3, prices, rules),
      ),
    );
  }

  const companyCount = companies.length;
  if (companyCount < profile.companyLimit) {
    const buildPriority =
      companyCount < 2
        ? 20
        : companyCount === 2 && (companies[1]?.aeLevel ?? 0) < 3
          ? 36
          : companyCount < 6
            ? 60
            : companyCount < 10
              ? 90
              : 140;
    const buildReason =
      companyCount < 2
        ? "Nova kompanija ti dodaje još jedan izvor proizvodnje i obično vredi više od sitnih kupovina sa strane."
        : companyCount === 2 && (companies[1]?.aeLevel ?? 0) < 3
          ? "Imaš otvoreno mesto za novu kompaniju, ali druga kompanija prvo treba da dođe do automatizacije 3 da ne koči razvoj."
          : companyCount < 6
            ? "Kada prve tri firme rade kako treba, širi se do šest kompanija."
            : companyCount < 10
              ? "Prvih šest firmi je gotovo. Ako ostaješ na ekonomiji, sledeći cilj je 10 kompanija."
              : "Kada prvih 10 firmi radi kako treba, izgradi još dve pa ih podiži ka automatizaciji 7.";
    push(
      buildInvestment(
        profile,
        "build",
        `Izgradi kompaniju ${companyCount + 1} (${nextType})`,
        buildReason,
        buildPriority,
        estimateBuildCost(companyCount, prices, rules),
      ),
    );
  }

  if ((companies[1]?.aeLevel ?? 0) < 3 && companies[1]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Podigni ${companyNameAt(companies, 1)} do automatizacije 3`,
        "Dovedi drugu firmu do automatizacije 3 da ne zaostaje za prvom.",
        30,
        estimateUpgradeCost(companies[1], 3, prices, rules),
      ),
    );
  }

  const first3Gap = companies.length >= 3 ? companyMissingLevel(companies, 3, 4) : null;
  if (first3Gap !== null && companies[first3Gap]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Podigni ${companyNameAt(companies, first3Gap)} do automatizacije 4`,
        "Pre novih firmi dovedi prve tri do nivoa na kojem stvarno donose prihod.",
        40 + first3Gap,
        estimateUpgradeCost(companies[first3Gap], 4, prices, rules),
      ),
    );
  }

  const first6ToAe4 = companies.length >= 6 ? companyMissingLevel(companies, 6, 4) : null;
  if (first6ToAe4 !== null && companies[first6ToAe4]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Podigni ${companyNameAt(companies, first6ToAe4)} do automatizacije 4`,
        "Pre automatizacije 5 prvo izjednači svih šest firmi na automatizaciji 4.",
        65 + first6ToAe4,
        estimateUpgradeCost(companies[first6ToAe4], 4, prices, rules),
      ),
    );
  }

  // Break rooms: simulated over 120 days, a second slot once a company reaches automation 4 and a
  // third at automation 6 adds about 2% to income without slowing the company plan. Employees are
  // close to break-even at base, so earlier slots buy little.
  if (rules.upgradesConfig.breakRoom) {
    const secondSlot = companies.findIndex((company) => company.aeLevel >= BREAK_ROOM_AUTOMATION_THRESHOLD[2] && company.breakRoomLevel < 2);
    if (secondSlot >= 0) {
      push(
        buildInvestment(
          profile,
          "upgrade",
          `Podigni break room u ${companyNameAt(companies, secondSlot)} na nivo 2`,
          "Drugo mesto za zaposlenog. Vredi kada ti je prvo mesto popunjeno i radnik je zadovoljan.",
          75 + secondSlot,
          estimateBreakRoomCost(companies[secondSlot], prices, rules),
          true,
        ),
      );
    }
    const thirdSlot = companies.findIndex((company) => company.aeLevel >= BREAK_ROOM_AUTOMATION_THRESHOLD[3] && company.breakRoomLevel === 2);
    if (thirdSlot >= 0) {
      push(
        buildInvestment(
          profile,
          "upgrade",
          `Podigni break room u ${companyNameAt(companies, thirdSlot)} na nivo 3`,
          "Treće mesto za zaposlenog. Skuplje je, pa dolazi tek kada su firme na automatizaciji 6.",
          160 + thirdSlot,
          estimateBreakRoomCost(companies[thirdSlot], prices, rules),
          true,
        ),
      );
    }
  }

  const firstSixAtAe4 = allCompaniesAtLeast(companies, 6, 4);
  const first6ToAe5 = firstSixAtAe4 ? companyMissingLevel(companies, 6, 5) : null;
  if (first6ToAe5 !== null && companies[first6ToAe5]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Podigni ${companyNameAt(companies, first6ToAe5)} do automatizacije 5`,
        "Dovedi prvih šest firmi do automatizacije 5 pre nego što odlučiš da li dalje ideš na ekonomiju ili rat.",
        80 + first6ToAe5,
        estimateUpgradeCost(companies[first6ToAe5], 5, prices, rules),
      ),
    );
  }

  const firstSixAtAe5 = allCompaniesAtLeast(companies, 6, 5);
  const first6ToAe6 = firstSixAtAe5 ? companyMissingLevel(companies, 6, 6) : null;
  if (first6ToAe6 !== null && companies[first6ToAe6]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Ratna grana: podigni ${companyNameAt(companies, first6ToAe6)} do automatizacije 6`,
        "Ovo je ratna grana. Radi je tek kada završiš osnovni ekonomski blok i želiš da zaustaviš dalje širenje.",
        150 + first6ToAe6,
        estimateUpgradeCost(companies[first6ToAe6], 6, prices, rules),
      ),
    );
  }

  const first10ToAe6 = companies.length >= 10 && firstSixAtAe5 ? companyMissingLevel(companies, 10, 6) : null;
  if (first10ToAe6 !== null && companies[first10ToAe6]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Ekonomska grana: podigni ${companyNameAt(companies, first10ToAe6)} do automatizacije 6`,
        "Kada izgradiš 10 firmi, podiži ih jednu po jednu do automatizacije 6.",
        130 + first10ToAe6,
        estimateUpgradeCost(companies[first10ToAe6], 6, prices, rules),
      ),
    );
  }

  const firstTenAtAe6 = allCompaniesAtLeast(companies, 10, 6);
  const first12ToAe7 = companies.length >= 12 && firstTenAtAe6 ? companyMissingLevel(companies, 12, 7) : null;
  if (first12ToAe7 !== null && companies[first12ToAe7]) {
    push(
      buildInvestment(
        profile,
        "upgrade",
        `Završni ekonomski blok: podigni ${companyNameAt(companies, first12ToAe7)} do automatizacije 7`,
        "Kada imaš svih 12 firmi, podiži ih do automatizacije 7 i završio si ovaj plan.",
        170 + first12ToAe7,
        estimateUpgradeCost(companies[first12ToAe7], 7, prices, rules),
      ),
    );
  }

  return options
    .sort((left, right) => left.priority - right.priority || (left.estimatedCost ?? Number.POSITIVE_INFINITY) - (right.estimatedCost ?? Number.POSITIVE_INFINITY))
    .slice(0, 4);
}

function nextCompanyGoal(companies: PlayerCompany[], nextType: string) {
  const count = companies.length;
  const stage = currentEcoStage(companies);

  switch (stage?.key) {
    case "first-company-ae3":
      return `Sada prvo dovedi ${companyNameAt(companies, 0)} do automatizacije 3, a energiju troši na samostalni rad.`;
    case "second-company-ae3":
      return count < 2
        ? `Sledeća kompanija treba da bude ${nextType}, pa odmah posle toga idi ka automatizaciji 3.`
        : `Kad završiš gradnju, ${companyNameAt(companies, 1)} diži do automatizacije 3.`;
    case "first-three-ae4":
      return count < 3
        ? `Izgradi kompaniju 3 (${nextType}), pa prve 3 firme zatvori na automatizaciji 4.`
        : "Pre daljeg širenja prve 3 kompanije diži do automatizacije 4.";
    case "first-six-ae4":
      return count < 6
        ? `Širi mrežu do 6 firmi. Sledeći tip može biti ${nextType}, a novih kompanija ne ostavljaj ispod automatizacije 4.`
        : "Zatvori ceo prvi blok od 6 firmi na automatizaciji 4.";
    case "first-six-ae5":
      return count > 6
        ? `Imaš ${count} kompanija, ali prvih 6 još nije na automatizaciji 5. Kompanije 7-${count} ostavi za posle.`
        : "Svih prvih 6 firmi dovedi do automatizacije 5.";
    case "first-ten-built":
      return `Imaš ${count} kompanija. Ostani na ekonomskoj grani i širi se do 10. Kada popuniš sva mesta, sledeći skill poen ide u broj kompanija.`;
    case "first-ten-ae6":
      return "Kada izgradiš 10 firmi, podigni svih 10 na automatizaciju 6.";
  }

  if (!allCompaniesAtLeast(companies, 12, 7)) {
    return "Posle ranog 1-20 plana zatvori 12 firmi i onda diži ceo ekonomski blok ka automatizaciji 7.";
  }

  return "Ekonomska grana je zatvorena: 12 firmi i automatizacija 7. Dalje biraš rat, zaposlene ili market.";
}

function storageWarning(companies: PlayerCompany[]) {
  const blocked = companies.find((company) => company.isStorageFull);
  if (!blocked) {
    return null;
  }

  return `Kompanija "${blocked.name}" je puna. Proširi skladište da ne gubiš proizvodnju.`;
}

function describeInvestmentGap(investment: InvestmentPlan | null) {
  if (!investment || investment.moneyShortfall === null || investment.moneyShortfall <= 0) {
    return null;
  }

  return `Za sledeći korak fali ti još ${investment.moneyShortfall.toFixed(2)} novca.`;
}

function roundTo(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function capitalizeFirst(value: string) {
  if (!value) {
    return value;
  }

  return value[0].toUpperCase() + value.slice(1);
}

function outputProductionPoints(itemCode: string, rules: GameConfigResponse) {
  return Math.max(1, rules.items[itemCode]?.productionPoints ?? 1);
}

function inputNeedPerOutputUnit(itemCode: string, needCode: string, rules: GameConfigResponse) {
  return rules.items[itemCode]?.productionNeeds?.[needCode] ?? 0;
}

function getCompanyDailyOutput(company: PlayerCompany, rules: GameConfigResponse) {
  const levels = rules.upgradesConfig.automatedEngine.levels;
  const knownLevel = levels[String(company.aeLevel)] ?? Object.values(levels).sort((left, right) => right.level - left.level)[0];
  // There are no location bonuses: automation produces its flat daily PP wherever the company is.
  const baseProd = knownLevel?.stats.dailyProd ?? 0;
  return roundTo(baseProd / outputProductionPoints(company.itemCode, rules), 3);
}

function buildCompanyEconomics(
  profile: PlayerProfile,
  prices: PriceMap,
  rules: GameConfigResponse,
  resourceFlow: ResourceFlowRow[],
): CompanyEconomyRow[] {
  const economics = profile.companies.map((company, index) => {
    const dailyOutput = getCompanyDailyOutput(company, rules);
    const outputPrice = prices[company.itemCode];
    const outputValuePerDay = outputPrice !== undefined ? roundTo(dailyOutput * outputPrice) : null;
    const needs = rules.items[company.itemCode]?.productionNeeds ?? {};
    let inputCostPerDay = 0;
    let inputCostKnown = true;

    for (const [needCode] of Object.entries(needs)) {
      const price = prices[needCode];
      if (price === undefined) {
        inputCostKnown = false;
        continue;
      }

      inputCostPerDay += dailyOutput * inputNeedPerOutputUnit(company.itemCode, needCode, rules) * price;
    }

    const normalizedInputCost =
      Object.keys(needs).length === 0 ? 0 : inputCostKnown ? roundTo(inputCostPerDay) : null;
    const netValuePerDay =
      outputValuePerDay !== null && normalizedInputCost !== null ? roundTo(outputValuePerDay - normalizedInputCost) : null;
    const marginPercent =
      outputValuePerDay !== null && outputValuePerDay > 0 && netValuePerDay !== null
        ? roundTo((netValuePerDay / outputValuePerDay) * 100, 1)
        : null;

    return {
      companyId: company.id,
      companyName: companyLabel(company.name, index),
      itemCode: company.itemCode,
      dailyOutput,
      outputValuePerDay,
      inputCostPerDay: normalizedInputCost,
      netValuePerDay,
      marginPercent,
      rank: 0,
      role: companyChainRole(company, profile.companies, resourceFlow, rules),
    };
  });

  return economics
    .sort((left, right) => (right.outputValuePerDay ?? Number.NEGATIVE_INFINITY) - (left.outputValuePerDay ?? Number.NEGATIVE_INFINITY))
    .map((row, index) => ({
      ...row,
      rank: index + 1,
    }));
}

function buildResourceFlow(companies: PlayerCompany[], rules: GameConfigResponse): ResourceFlowRow[] {
  const produced = new Map<string, number>();
  const used = new Map<string, number>();

  for (const company of companies) {
    const dailyOutput = getCompanyDailyOutput(company, rules);
    produced.set(company.itemCode, (produced.get(company.itemCode) ?? 0) + dailyOutput);

    const needs = rules.items[company.itemCode]?.productionNeeds ?? {};
    for (const [needCode] of Object.entries(needs)) {
      used.set(needCode, (used.get(needCode) ?? 0) + dailyOutput * inputNeedPerOutputUnit(company.itemCode, needCode, rules));
    }
  }

  const itemCodes = [...new Set([...produced.keys(), ...used.keys()])];
  return itemCodes
    .map((itemCode) => {
      const producedPerDay = roundTo(produced.get(itemCode) ?? 0, 3);
      const usedPerDay = roundTo(used.get(itemCode) ?? 0, 3);
      const netPerDay = roundTo(producedPerDay - usedPerDay, 3);
      const sufficiencyPercent = usedPerDay > 0 ? roundTo((producedPerDay / usedPerDay) * 100, 1) : null;
      const status: ResourceFlowRow["status"] =
        netPerDay < 0 ? "bottleneck" : sufficiencyPercent !== null && sufficiencyPercent <= 105 ? "balanced" : "surplus";

      return {
        itemCode,
        label: itemLabel(itemCode),
        producedPerDay,
        usedPerDay,
        netPerDay,
        sufficiencyPercent,
        status,
      };
    })
    .sort((left, right) => {
      const statusWeight: Record<ResourceFlowRow["status"], number> = { bottleneck: 0, balanced: 1, surplus: 2 };
      return (
        statusWeight[left.status] - statusWeight[right.status] ||
        left.netPerDay - right.netPerDay ||
        left.label.localeCompare(right.label)
      );
    });
}

function buildEconomySummary(
  companyEconomics: CompanyEconomyRow[],
  resourceFlow: ResourceFlowRow[],
  prices: PriceMap,
  selfWork: SelfWorkEstimate | null,
): EconomySummary {
  const grossRows = companyEconomics.filter((row) => row.outputValuePerDay !== null);
  const topEarner = [...grossRows].sort((left, right) => (right.outputValuePerDay ?? 0) - (left.outputValuePerDay ?? 0))[0] ?? null;

  let sellableValueKnown = true;
  let internalUseValueKnown = true;
  let marketInputShortfallKnown = true;
  let sellableValuePerDay = 0;
  let internalUseValuePerDay = 0;
  let marketInputShortfallValuePerDay = 0;

  for (const row of resourceFlow) {
    const price = prices[row.itemCode];
    if (price === undefined) {
      if (row.netPerDay > 0) {
        sellableValueKnown = false;
      }
      if (row.usedPerDay > 0) {
        internalUseValueKnown = false;
      }
      if (row.netPerDay < 0) {
        marketInputShortfallKnown = false;
      }
      continue;
    }

    if (row.netPerDay > 0) {
      sellableValuePerDay += row.netPerDay * price;
    }

    if (row.usedPerDay > 0) {
      internalUseValuePerDay += Math.min(row.producedPerDay, row.usedPerDay) * price;
    }

    if (row.netPerDay < 0) {
      marketInputShortfallValuePerDay += Math.abs(row.netPerDay) * price;
    }
  }

  const sellable = sellableValueKnown ? roundTo(sellableValuePerDay) : null;
  const selfWorkValuePerDay = selfWork?.valuePerDay ?? null;
  const planningIncomePerDay =
    sellable === null && selfWorkValuePerDay === null ? null : roundTo((sellable ?? 0) + (selfWorkValuePerDay ?? 0));

  return {
    sellableValuePerDay: sellable,
    internalUseValuePerDay: internalUseValueKnown ? roundTo(internalUseValuePerDay) : null,
    marketInputShortfallValuePerDay: marketInputShortfallKnown ? roundTo(marketInputShortfallValuePerDay) : null,
    grossProductionValuePerDay: grossRows.length === companyEconomics.length ? roundTo(grossRows.reduce((sum, row) => sum + (row.outputValuePerDay ?? 0), 0)) : null,
    topEarnerCompanyId: topEarner?.companyId ?? null,
    topEarnerLabel: topEarner ? `${capitalizeFirst(itemLabel(topEarner.itemCode))} · ${topEarner.companyName}` : null,
    selfWorkValuePerDay: selfWorkValuePerDay === null ? null : roundTo(selfWorkValuePerDay),
    planningIncomePerDay,
    estimated: true,
  };
}

export function buildEconomyAssumptions(): EconomyAssumption[] {
  return [
    {
      label: "Dnevni output",
      formula: "Dnevni PP automatizacije ÷ PP po komadu proizvoda",
      note: "Lokacija više ne daje bonus automatizaciji. Zaposleni i samostalni rad dodaju proizvodnju povrh ovoga.",
    },
    {
      label: "Dnevni input",
      formula: "Dnevni output x productionNeeds inputa",
      note: "Potrošnja prati javni game config recept. Beton i čelik troše 10 input resursa po jednoj output jedinici, što u praksi znači da jedna jednako jaka input firma hrani jednu output firmu.",
    },
    {
      label: "Supply chain saldo",
      formula: "Višak za prodaju = max(proizvedeno - potrošeno, 0); input sa marketa = max(potrošeno - proizvedeno, 0)",
      note: "Računam sa poslednjom sačuvanom cenom sa marketa. Stvarna prodajna cena može da bude drugačija.",
    },
    {
      label: "Samostalni rad",
      formula: "(obnova energije na sat x 24 ÷ 10) radova x proizvodnja po radu x vrednost PP",
      note: "Energija se obnavlja 10% na sat, pa je pun dan rada isto što i trošenje energije pre nego što se napuni.",
    },
  ];
}

function buildBottleneckResolutionTip(
  profile: PlayerProfile,
  rules: GameConfigResponse,
  bottleneck: ResourceFlowRow,
) {
  const affectedCompanies = profile.companies.filter((company) =>
    Object.keys(rules.items[company.itemCode]?.productionNeeds ?? {}).includes(bottleneck.itemCode),
  );
  if (affectedCompanies.length === 0) {
    return null;
  }

  const affectedProducts = [...new Set(affectedCompanies.map((company) => capitalizeFirst(itemLabel(company.itemCode))))];
  const producerCompanies = profile.companies.filter((company) => company.itemCode === bottleneck.itemCode);
  const weakestProducer =
    [...producerCompanies].sort((left, right) => left.aeLevel - right.aeLevel)[0] ?? null;
  const actions: string[] = [];

  if (profile.companies.length < profile.companyLimit) {
    actions.push(`ako ti sledeći slobodan slot nije hitniji za drugi korak plana, razmotri još jednu fabriku na ${itemLabel(bottleneck.itemCode)}`);
  }

  if (weakestProducer) {
    actions.push(
      `digneš automatizaciju na firmi "${weakestProducer.name.trim() || "Kompanija"}", jer ti je to trenutno najslabiji proizvođač resursa ${itemLabel(bottleneck.itemCode)}`,
    );
  }

  if (actions.length === 0) {
    return null;
  }

  const downstreamText =
    affectedProducts.length === 1
      ? `${affectedProducts[0]} trpi`
      : `${affectedProducts.slice(0, -1).join(", ")} i ${affectedProducts.at(-1)} trpe`;

  return {
    title: `${capitalizeFirst(bottleneck.label)} koči ostatak lanca`,
    body: `Pošto ti fali ${itemLabel(bottleneck.itemCode)}, ${downstreamText}. Manjak je oko ${Math.abs(bottleneck.netPerDay).toFixed(2)} komada dnevno. Najpametnije je da ${actions.join(" ili ")}.`,
    severity: "high" as const,
  };
}

function activeCompaniesPhrase(count: number) {
  const noun = companyNoun(count);
  if (noun === "firma") return `${count} aktivnu firmu`;
  return noun === "firme" ? `${count} aktivne firme` : `${count} aktivnih firmi`;
}

function disabledCompaniesTitle(count: number) {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return count === 1 ? "Jedna firma je isključena" : `${count} firma je isključena`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} firme su isključene`;
  return `${count} firmi je isključeno`;
}

function buildImprovementTips(params: {
  profile: PlayerProfile;
  disabledCompanyCount: number;
  rules: GameConfigResponse;
  nextInvestment: InvestmentPlan | null;
  setupWarnings: string[];
  skillWarning: string | null;
  storageIssue: string | null;
  resourceFlow: ResourceFlowRow[];
  companyEconomics: CompanyEconomyRow[];
}): ImprovementTip[] {
  const { profile, disabledCompanyCount, rules, nextInvestment, setupWarnings, skillWarning, storageIssue, resourceFlow, companyEconomics } = params;
  const tips: ImprovementTip[] = [];

  if (disabledCompanyCount > 0) {
    tips.push({
      title: disabledCompaniesTitle(disabledCompanyCount),
      body: `Broj kompanija ti dozvoljava ${activeCompaniesPhrase(profile.companyLimit)}. Isključene firme ne proizvode, a zaposleni u njima ne rade. Poeni u Broj kompanija ih vraćaju u rad.`,
      severity: profile.level <= 25 ? "high" : "medium",
    });
  }

  if (skillWarning) {
    tips.push({
      title: "Vrati skillove na ekonomski plan",
      body: skillWarning,
      severity: "high",
    });
  }

  if (storageIssue) {
    tips.push({
      title: "Skladište ti seče proizvodnju",
      body: storageIssue,
      severity: "high",
    });
  }

  for (const warning of setupWarnings) {
    tips.push({
      title: "Lanac ne može da radi",
      body: warning,
      severity: "high",
    });
  }

  const bottleneck = resourceFlow.find((row) => row.status === "bottleneck");
  if (bottleneck) {
    const resolutionTip = buildBottleneckResolutionTip(profile, rules, bottleneck);
    if (resolutionTip) {
      tips.push(resolutionTip);
    } else {
      tips.push({
        title: `${capitalizeFirst(bottleneck.label)} je usko grlo`,
        body: `Dnevno ti fali oko ${Math.abs(bottleneck.netPerDay).toFixed(2)} ${itemLabel(bottleneck.itemCode)}. Bez toga deo lanca stoji ili zavisi od marketa.`,
        severity: "high",
      });
    }
  }

  const weakCompany = companyEconomics.find((row) => row.netValuePerDay !== null && row.netValuePerDay <= 0.25);
  if (weakCompany) {
    tips.push({
      title: `${itemLabel(weakCompany.itemCode)} trenutno slabo nosi račun`,
      body:
        weakCompany.netValuePerDay !== null && weakCompany.netValuePerDay <= 0
          ? `Firma "${weakCompany.companyName}" ti po ovoj proceni ne pravi praktično nikakav dnevni višak. Proveri da li je pravi proizvod za ovaj blok.`
          : `Firma "${weakCompany.companyName}" pravi vrlo tanak dnevni višak. Pre novog širenja proveri da li joj nedostaje input ili je automatizacija preniska.`,
      severity: "medium",
    });
  }

  if (nextInvestment && !nextInvestment.affordableNow && nextInvestment.moneyShortfall !== null && nextInvestment.moneyShortfall > 0) {
    tips.push({
      title: "Sačuvaj keš za preporučeno ulaganje",
      body: `Za ovaj korak fali ti još ${nextInvestment.moneyShortfall.toFixed(2)} novca. Do tada preskoči sporedne kupovine.`,
      severity: "medium",
    });
  }

  if (profile.level <= 25 && profile.companies.length >= profile.companyLimit && profile.availableSkillPoints <= 0) {
    tips.push({
      title: "Treba ti mesto za sledeću firmu",
      body: `Imaš ${profile.companies.length}/${profile.companyLimit} firmi. Ako je prvih šest završeno, sledeći poen uloži u broj kompanija.`,
      severity: "low",
    });
  }

  const severityWeight = { high: 0, medium: 1, low: 2 } as const;
  const tipRank = (tip: ImprovementTip) => {
    if (tip.title.includes("isključen")) return -2;
    return tip.title.includes("usko grlo") || tip.title.includes("koči ostatak lanca") ? -1 : 0;
  };
  return tips
    .filter((tip, index, list) => list.findIndex((candidate) => candidate.title === tip.title && candidate.body === tip.body) === index)
    .sort((left, right) => severityWeight[left.severity] - severityWeight[right.severity] || tipRank(left) - tipRank(right))
    .slice(0, 3);
}

function buildMissionSignal(profile: PlayerProfile, marketMinLevel: number): MissionSignal {
  if (profile.level < marketMinLevel) {
    return {
      headline: "Prvo završi misije.",
      body: `Guraj misije što pre da stigneš do nivoa ${marketMinLevel} i otključaš market. Bez marketa si mnogo sporiji i skuplji igrač.`,
      urgency: "high",
    };
  }

  if (profile.availableSkillPoints > 0) {
    return {
      headline: "Završi preostale misije danas.",
      body: "Misije i posle otključavanja marketa daju najviše XP-a. Uz njih idu i prekretnice, koje se pune same dok radiš i proizvodiš.",
      urgency: "medium",
    };
  }

  return {
    headline: "Ne preskači lake misije.",
    body: "Propušten dnevni i nedeljni XP ne možeš kasnije da nadoknadiš. Mesečne misije i prekretnice te čekaju, ali dnevni set ne.",
    urgency: "medium",
  };
}

function formatCountdown(targetIso: string, now = new Date()) {
  const diffMs = new Date(targetIso).getTime() - now.getTime();
  if (diffMs <= 0) {
    return "upravo";
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `za ${minutes}m`;
  }

  if (minutes === 0) {
    return `za ${hours}h`;
  }

  return `za ${hours}h ${minutes}m`;
}

function buildMissionBoard(profile: PlayerProfile, rules: GameConfigResponse, dates: GameDatesResponse, now: Date): MissionBoard {
  const marketMinLevel = rules.user.marketMinLevel;
  const marketUnlocked = profile.level >= marketMinLevel;
  const schedule = xpScheduleFromRules(rules);
  const dailyReset = formatCountdown(dates.dailyMissionRegenAt, now);
  const weeklyReset = formatCountdown(dates.weeklyMissionRegenAt, now);
  const monthlyReset = dates.monthlyMissionRegenAt ? formatCountdown(dates.monthlyMissionRegenAt, now) : null;
  const openSkillPoints = profile.availableSkillPoints;

  const cards: MissionBoardCard[] = [
    {
      label: "Pristup marketu",
      value: marketUnlocked ? "otključan" : `${profile.level}/${marketMinLevel}`,
      status: marketUnlocked ? "done" : "current",
      body: marketUnlocked
        ? "Market je otvoren, pa sada možeš da kupiš resurse koji ti nedostaju."
        : `Do nivoa ${marketMinLevel} misije imaju veći prioritet od skoro svih sporednih troškova.`,
    },
    {
      label: "Dnevni reset",
      value: dailyReset,
      status: "current",
      body: `Dnevne misije nose ${schedule.dailyMissionXp} XP zajedno sa bonusom za sve završene. Ne ulazi u reset sa nezavršenim setom.`,
    },
    {
      label: "Nedeljni reset",
      value: weeklyReset,
      status: "upcoming",
      body: `Nedeljne misije nose ${schedule.weeklyMissionXp} XP i nestaju posle reseta. Završi ih dok su dostupne.`,
    },
  ];

  if (monthlyReset && schedule.monthlyMissionXp > 0) {
    cards.push({
      label: "Mesečni reset",
      value: monthlyReset,
      status: "upcoming",
      body: `Mesečne misije nose ${schedule.monthlyMissionXp} XP. To je najveći pojedinačni XP paket u igri, pa ih planiraj kroz ceo mesec.`,
    });
  }

  if (profile.progression.milestoneTiersClaimed > 0 || profile.progression.milestoneXpClaimed > 0) {
    cards.push({
      label: "Prekretnice",
      value: `${profile.progression.milestoneTiersClaimed} nivoa`,
      status: "current",
      body: `Iz prekretnica si do sada uzeo ${profile.progression.milestoneXpClaimed.toLocaleString("sr-RS")} XP. One se pune same dok radiš, proizvodiš i otvaraš kutije.`,
    });
  }

  cards.push({
    label: "Poeni za veštine",
    value: openSkillPoints > 0 ? `${openSkillPoints} čeka` : "nema viška",
    status: openSkillPoints > 0 ? "current" : "upcoming",
    body:
      openSkillPoints > 0
        ? "Imaš neuložene skill poene. Proveri ispod gde ide sledeći."
        : "Za sledeći skill poen treba ti još XP-a, zato nastavi sa misijama.",
  });

  return {
    headline: marketUnlocked ? "Market je otvoren, ali ne preskači XP." : "Do marketa XP skupljaj kroz misije.",
    body: marketUnlocked
      ? "Market je otključan, ali misije i prekretnice i dalje daju XP i nove skill poene."
      : `Pun dan ti nosi ${schedule.dailyTotalXp} XP iz dnevnih misija i dnevne nagrade.`,
    sourceNote: "Prikaz je zasnovan na tvom nivou, XP pravilima iz igre i vremenima resetovanja iz javnih podataka.",
    cards,
  };
}

function buildProgressSignals(profile: PlayerProfile, marketMinLevel: number): ProgressSignal[] {
  return [
    {
      label: `Market na nivou ${marketMinLevel}`,
      status: profile.level >= marketMinLevel ? "done" : "current",
      body:
        profile.level >= marketMinLevel
          ? "Market je otključan. Sada možeš da kupiš krečnjak, čelik i druge resurse koji ti nedostaju."
          : `Do nivoa ${marketMinLevel} market još nije tvoj. Zato misije i XP imaju veći prioritet od skoro svega ostalog.`,
    },
    {
      label: "Osnovni ekonomski blok",
      status: allCompaniesAtLeast(profile.companies, 6, 5)
        ? "done"
        : profile.companies.length >= 2
          ? "current"
          : "upcoming",
      body:
        allCompaniesAtLeast(profile.companies, 6, 5)
          ? "Završio si osnovni ekonomski blok: 6 firmi i automatizacija 5 na tom početnom jezgru."
          : profile.companies.length < 2
            ? "Prve dve firme treba da čine lanac: sirovina i proizvod od nje, kao gvožđe i čelik. Bez tog para ćeš stalno kupovati materijal."
            : profile.companies.length > 6
              ? `Imaš ${profile.companies.length} firmi, ali prvih 6 još nije na automatizaciji 5. Njih dovrši pre novih firmi.`
              : "Prvih 6 firmi dovedi do automatizacije 5.",
    },
    {
      label: "Širenje ka 10 firmi",
      status: allCompaniesAtLeast(profile.companies, 10, 6)
        ? "done"
        : allCompaniesAtLeast(profile.companies, 6, 5) || profile.companies.length >= 7
          ? "current"
          : "upcoming",
      body: allCompaniesAtLeast(profile.companies, 10, 6)
        ? "Imaš 10 firmi i sve su na automatizaciji 6. Ovaj deo plana je gotov."
        : allCompaniesAtLeast(profile.companies, 6, 5)
          ? profile.companies.length >= profile.companyLimit && profile.companies.length < 10
            ? `Imaš ${profile.companies.length}/${profile.companyLimit} firmi. Sledeći ekonomski korak nije rat, nego novi slot i širenje do 10 firmi.`
            : "Prvih 6 firmi je gotovo. Sada idi do 10 firmi, pa ih podigni na automatizaciju 6."
          : profile.companies.length > 6
            ? `Imaš ${profile.companies.length} firmi, ali pre širenja ka 10 firmi osnovni blok od prvih 6 firmi mora da dođe do automatizacije 5.`
            : "Pre širenja ka 10 firmi, osnovni blok od prvih 6 firmi mora da dođe do automatizacije 5.",
    },
  ];
}

function buildSkillWarning(profile: PlayerProfile) {
  if (profile.level > 20) {
    return null;
  }

  const investedWarSkills = [
    ["attack", "Attack"],
    ["criticalChance", "Critical chance"],
    ["criticalDamages", "Critical damage"],
    ["precision", "Precision"],
    ["dodge", "Dodge"],
    ["lootChance", "Loot chance"],
  ].filter(([code]) => profile.warSkills[code as keyof PlayerProfile["warSkills"]] > 0);

  if (investedWarSkills.length === 0) {
    return null;
  }

  const labels = investedWarSkills.map(([, label]) => label).join(", ");
  return `Do nivoa 20 ratni skillovi usporavaju ovaj ekonomski plan. Kod tebe su već dignuti ${labels}. ${
    profile.freeSkillResets > 0 ? "Imaš besplatan skill reset, iskoristi ga." : "Ako radiš skill reset, vrati poene u energiju, proizvodnju i broj kompanija."
  }`;
}

// Raising a skill to level n costs n points, so held points may not yet buy the next step.
function canAffordSkill(profile: PlayerProfile, target: SkillTarget) {
  return profile.availableSkillPoints >= target.level;
}

function buildSkillSavingTip(profile: PlayerProfile, nextSkill: SkillTarget) {
  const points = profile.availableSkillPoints;
  if (points <= 0) {
    return null;
  }

  const held = `Imaš ${points} neraspoređen${points === 1 ? "" : "a"} ${points === 1 ? "poen" : "poena"}.`;
  if (!canAffordSkill(profile, nextSkill)) {
    return `${held} ${labelSkill(nextSkill.code)} ${nextSkill.level} košta ${nextSkill.level}, pa ih sačuvaj: svaki novi nivo ti donosi još 4 poena.`;
  }
  return `${held} Uloži ih odmah: svaki poen u energiju ili proizvodnju odmah diže samostalni rad, a neuloženi poeni ne rade ništa.`;
}

function hasWarSkillDeviation(profile: PlayerProfile) {
  if (profile.level > 20) {
    return false;
  }

  return Object.values(profile.warSkills).some((level) => level > 0);
}

function buildContextualWarnings(profile: PlayerProfile, marketMinLevel: number): string[] {
  const warnings: string[] = [];

  if (profile.level < marketMinLevel) {
    warnings.push(`Dok nisi nivo ${marketMinLevel}, nemoj da rasipaš novac. Misije i XP ka marketu važniji su od skoro svake spontane kupovine.`);
  }
  if (profile.level <= 10) {
    warnings.push("Energija se napuni za 10 sati. Uđi bar dva puta dnevno i potroši je na samostalni rad, inače obnova propada.");
    warnings.push("Na početku ne prodaj čelik i beton. Čelik ti treba za automatizaciju i break room, a beton za nove firme.");
    warnings.push("Ne troši ozbiljan novac na rat i skupu opremu. Na startu rat služi za misije, loot i učenje sistema.");
  }
  if (profile.money > 0 && profile.companies.length < profile.companyLimit) {
    warnings.push("Imaš slobodno mesto za firmu. Nemoj da gomilaš keš bez razloga ako već možeš da ga uložiš u gradnju ili unapređenje.");
  }

  return warnings;
}

// Before the market opens a player can only use what their own companies make, so a product company
// whose input nobody in the account produces cannot run at all.
function buildSetupWarnings(profile: PlayerProfile, rules: GameConfigResponse, marketMinLevel: number): string[] {
  if (profile.level >= marketMinLevel) {
    return [];
  }

  const owned = new Set(profile.companies.map((company) => company.itemCode));
  const warnings: string[] = [];
  for (const company of profile.companies) {
    const missing = Object.keys(rules.items[company.itemCode]?.productionNeeds ?? {}).filter((input) => !owned.has(input));
    for (const input of missing) {
      warnings.push(
        `Firma "${company.name.trim() || "Kompanija"}" pravi ${itemLabel(company.itemCode)} od resursa ${itemLabel(input)}, a njega ne praviš, dok ti se market otvara tek na nivou ${marketMinLevel}. Napravi firmu za ${itemLabel(input)} ili za sada promeni proizvod.`,
      );
    }
  }

  return [...new Set(warnings)];
}

function buildEarlyChecklist(
  profile: PlayerProfile,
  rules: GameConfigResponse,
  unlocks: TrainerAdvice["unlocks"],
  selfWork: SelfWorkEstimate | null,
  nextSkill: SkillTarget,
  now: Date,
): ChecklistStep[] {
  const marketMinLevel = unlocks.market;
  const firstCompany = profile.companies[0];
  const slots = profile.companies.reduce((sum, company) => sum + employeeSlots(company.breakRoomLevel, rules), 0);
  const steps: ChecklistStep[] = [];

  steps.push({
    label: "Uradi misije do marketa",
    status: profile.level >= marketMinLevel ? "done" : "current",
    body:
      profile.level >= marketMinLevel
        ? "Market je otključan, pa više nisi zaglavljen bez normalne kupovine resursa."
        : `Dok ne dođeš do nivoa ${marketMinLevel}, misije i XP imaju prednost nad skoro svim ostalim.`,
  });

  steps.push({
    label: "Potroši energiju na samostalni rad",
    status: "current",
    body: selfWork
      ? `Jedan rad ti donosi ${Math.round(selfWork.ppPerAction)} PP. Pun dan je oko ${Math.round(selfWork.actionsPerDay)} radova, a energija se napuni za 10 sati, pa uđi bar dva puta dnevno.`
      : "Samostalni rad u svojoj firmi je sada najveći dnevni izvor proizvodnje. Ne puštaj da energija stoji puna.",
  });

  const dailySet = rules.mission?.reward?.daily;
  const weeklySet = rules.mission?.reward?.weekly;
  if (dailySet?.money || weeklySet?.money) {
    const claimed = claimedFromProfile(profile.missionSets, profile.progression.lastDailyRewardClaimedAt, now);
    steps.push({
      label: "Pokupi nagradu za ceo set misija",
      status: claimed.dailyMissions ? "done" : "current",
      body: `Kada završiš 70% misija iz seta, set nosi i svoju nagradu: dnevni ${dailySet?.money ?? 0} novca i ${dailySet?.xpWhenFinished ?? 0} XP, nedeljni ${weeklySet?.money ?? 0} novca i ${weeklySet?.xpWhenFinished ?? 0} XP.`,
    });
  }

  const pointsHeld = profile.availableSkillPoints;
  const affordable = canAffordSkill(profile, nextSkill);
  steps.push({
    label: "Uloži skill poene",
    status: pointsHeld <= 0 ? "done" : affordable ? "current" : "upcoming",
    body:
      pointsHeld <= 0
        ? "Svi poeni su uloženi."
        : affordable
          ? `Imaš ${pointsHeld} neuloženih poena. Energija i proizvodnja odmah dižu samostalni rad.`
          : `Imaš ${pointsHeld}, a ${labelSkill(nextSkill.code)} ${nextSkill.level} košta ${nextSkill.level}. Sačuvaj ih do sledećeg nivoa.`,
  });

  if (profile.level <= 10 || profile.companies.length < 2) {
    steps.push({
      label: "Napravi drugu firmu",
      status: profile.companies.length >= 2 ? "done" : profile.companies.length === 1 ? "current" : "upcoming",
      body:
        profile.companies.length >= 2
          ? "Druga firma već radi."
          : "Uz gvožđe iz prve firme, druga na čeliku daje ti čelik za automatizaciju i break room i pre marketa.",
    });
  }

  steps.push({
    label: "Zaposli radnika na svako slobodno mesto",
    status: profile.companies.length > 0 ? "current" : "upcoming",
    body: `Tvoje firme imaju ${slots} ${slots === 1 ? "mesto" : "mesta"} za zaposlene. Tri kandidata koštaju ${EMPLOYEE_RECRUIT_ENERGY} energije, a zaposlenje je besplatno. Plata je otprilike ono što radnik napravi, pa zaradu donose bonusi.`,
  });

  steps.push({
    label: "Podigni prvu firmu na automatizaciju 2, pa 3",
    status: (firstCompany?.aeLevel ?? 0) >= 3 ? "done" : firstCompany ? "current" : "upcoming",
    body:
      (firstCompany?.aeLevel ?? 0) >= 3
        ? "Prva firma je već prešla važan početni prag automatizacije."
        : "Automatizacija proizvodi i kada nisi online. Prva dva nivoa se najbrže vraćaju.",
  });

  steps.push({
    label: `Uzmi posao menadžera${profile.level < unlocks.managerJob ? ` od nivoa ${unlocks.managerJob}` : ""}`,
    status: profile.level >= unlocks.managerJob ? "current" : "upcoming",
    body: "Menadžer vodi tuđu firmu za platu po poenu menadžmenta. Ne troši energiju, pa ide uz samostalni rad, a ne umesto njega.",
  });

  if (profile.level <= 10) {
    steps.push({
      label: "Prodaj višak, ali sačuvaj čelik i beton",
      status: "current",
      body: "Na početku prodaješ većinu viška za razvoj ekonomije, ali čelik čuvaj za unapređenja, a beton za nove firme.",
    });
  }

  return steps;
}

function buildFollowUp(
  companyMilestones: BuildMilestone[],
  earlyChecklist: ChecklistStep[],
  planComplete: boolean,
): { label: string; reason: string } | null {
  if (planComplete) return null;

  const currentIndex = companyMilestones.findIndex((milestone) => milestone.status === "current");
  const nextMilestone = companyMilestones
    .slice(currentIndex + 1)
    .find((milestone) => milestone.status === "upcoming");
  if (nextMilestone) return { label: nextMilestone.label, reason: "sledeći potez posle ovog" };

  const nextStep = earlyChecklist.find((step) => step.status !== "done");
  return nextStep ? { label: nextStep.label, reason: "sledeći potez posle ovog" } : null;
}

export function createTrainerAdvice(
  profile: PlayerProfile,
  prices: PriceMap,
  rules: GameConfigResponse,
  dates: GameDatesResponse,
  now = new Date(),
  extras: TrainerAdviceExtras = {},
): TrainerAdvice {
  const activeProfile = { ...profile, companies: activeCompanies(profile) };
  const unlocks = {
    market: unlockLevel(rules, "market"),
    managerJob: unlockLevel(rules, "managerJob"),
    fightSkills: unlockLevel(rules, "fightSkills"),
  };
  const marketMinLevel = unlocks.market;
  const selfWork = calculateSelfWork(
    profile.workCapacity,
    extras.ppMoneyValue ?? null,
    rules.user.energyCostPerAction ?? DEFAULT_ENERGY_COST_PER_ACTION,
  );
  const skillBalance = profile.level <= 25 ? selfWorkSkillBalance(profile, rules) : null;
  const { target: nextSkill, reason: nextSkillReason } = nextSkillTarget(activeProfile, rules);
  const suggestedNextCompany = nextCompanyType(activeProfile, rules);
  const rankedInvestments = rankInvestments(activeProfile, prices, rules, suggestedNextCompany);
  const storageIssue = storageWarning(activeProfile.companies);
  const missionSignal = buildMissionSignal(profile, marketMinLevel);
  const missionPriorityMode = profile.level < marketMinLevel;
  const missionBoard = buildMissionBoard(profile, { ...rules, user: { ...rules.user, marketMinLevel } }, dates, now);
  const progressSignals = buildProgressSignals(activeProfile, marketMinLevel);
  const setupWarnings = buildSetupWarnings(activeProfile, rules, marketMinLevel);
  const contextualWarnings = buildContextualWarnings(activeProfile, marketMinLevel);
  const skillWarning = buildSkillWarning(profile);
  const skillSavingTip = buildSkillSavingTip(profile, nextSkill);
  const earlyChecklist = buildEarlyChecklist(activeProfile, rules, unlocks, selfWork, nextSkill, now);
  const resourceFlow = buildResourceFlow(activeProfile.companies, rules);
  const companyEconomics = buildCompanyEconomics(activeProfile, prices, rules, resourceFlow);
  const economySummary = buildEconomySummary(companyEconomics, resourceFlow, prices, selfWork);
  const economyAssumptions = buildEconomyAssumptions();
  const warSkillDeviation = hasWarSkillDeviation(activeProfile);
  const isCoreEcoBlockDone = allCompaniesAtLeast(activeProfile.companies, 6, 5);
  const canRaiseNextSkill = hasActionableSkillTarget(activeProfile, nextSkill);
  const canAffordNextSkill = canRaiseNextSkill && canAffordSkill(profile, nextSkill);
  const isAtCompanyCap = activeProfile.companies.length >= activeProfile.companyLimit;
  const needsCompanySlotForEcoExpansion =
    activeProfile.companies.length < 10 &&
    isAtCompanyCap &&
    (isCoreEcoBlockDone || rankedInvestments.every((plan) => plan.isBreakRoom));
  const nextInvestment = needsCompanySlotForEcoExpansion ? null : (rankedInvestments[0] ?? null);
  const alternativeInvestments = needsCompanySlotForEcoExpansion ? rankedInvestments : rankedInvestments.slice(1);

  const hasFullEcoEasterEgg = isBeginnerPlanComplete(profile);
  const companyGoalText =
    hasFullEcoEasterEgg
      ? "Početni ekonomski plan je završen: svih 12 firmi je na automatizaciji 7."
      : nextCompanyGoal(activeProfile.companies, suggestedNextCompany);

  let headline = "Nastavi da ulažeš u ekonomiju.";
  let summary = "Sledeći višak novca uloži u firmu ili automatizaciju koju sam izdvojio ispod.";
  let rationale =
    "Keš koji stoji ne proizvodi ništa. Nova firma ili automatizacija ti svakog dana vraća deo uloženog.";
  let recommendationType: TrainerAdvice["recommendationType"] = "steady";
  let skillMove: TrainerAdvice["skillMove"] = null;

  if (hasFullEcoEasterEgg) {
    // Closing message once the whole plan is done: all 12 companies at automation 7.
    headline = "Prešo si igricu brt, šta tražiš ovde?";
    summary = "Imaš svih 12 firmi i sve su na automatizaciji 7. Početni ekonomski trener za tebe je završio posao.";
    rationale = "Nema više razloga da te vodim kroz početne korake. Dalje možeš na rat, zaposlene, market ili neki svoj plan.";
  } else if (warSkillDeviation) {
    headline = "Uradi skill reset i vrati nalog na ekonomski put.";
    summary =
      profile.freeSkillResets > 0
        ? "Do nivoa 20 ratni skillovi usporavaju ovaj ekonomski plan. Imaš besplatan skill reset, pa vrati poene u ekonomiju."
        : "Na početnom planu do nivoa 20 ratni skillovi usporavaju razvoj. Sledeći najisplativiji potez ti je da resetuješ skillove i vratiš poene u ekonomiju.";
    rationale =
      "Rani nalog najbrže raste kroz energiju, proizvodnju i broj kompanija. Svaki poen u ratnim skillovima u ovoj fazi usporava samostalni rad, firme i otključavanje sledećih slotova.";
    recommendationType = "skill";
  } else if (storageIssue) {
    headline = "Prvo proširi skladište.";
    summary = storageIssue;
    rationale = "Puna kompanija ne zarađuje, a zaposleni u njoj gube sreću. Svaki sat zastoja ti usporava ceo početni plan razvoja.";
    recommendationType = "storage";
  } else if (skillBalance && profile.freeSkillResets > 0) {
    headline = `Iskoristi besplatan reset: energija ${skillBalance.bestEnergyLevel}, proizvodnja ${skillBalance.bestProductionLevel}.`;
    // A reset refunds every point; without buying Companies back, companies get disabled.
    const keepSkills = ([["companies", "Broj kompanija"], ["management", "Menadžment"]] as const)
      .filter(([code]) => profile.skills[code] > 0)
      .map(([code, label]) => `${label} ${profile.skills[code]}`);
    summary = `Sa istim poenima samostalni rad ti donosi oko ${Math.round(skillBalance.gainPercent)}% više: ${Math.round(skillBalance.bestPpPerDay).toLocaleString("sr-RS")} umesto ${Math.round(skillBalance.currentPpPerDay).toLocaleString("sr-RS")} PP dnevno.${
      keepSkills.length ? ` Ostale veštine vrati kao pre: ${keepSkills.join(", ")}.` : ""
    }`;
    rationale = "Samostalni rad je energija puta proizvodnja, pa poeni rade najviše kada su te dve veštine u ravnoteži.";
    recommendationType = "skill";
    skillMove = "reset";
  } else if (profile.availableSkillPoints >= 2 && canAffordNextSkill) {
    headline = `Uloži ${profile.availableSkillPoints} poena u veštine, počni sa: ${labelSkill(nextSkill.code)} ${nextSkill.level}.`;
    summary = "Neuloženi poeni ne rade ništa. Energija i proizvodnja odmah dižu samostalni rad, a broj kompanija otvara mesto za novu firmu.";
    rationale = nextSkillReason;
    recommendationType = "skill";
    skillMove = "spend";
  } else if (nextInvestment?.kind === "build" && nextInvestment.affordableNow) {
    headline = `Pravi novu kompaniju sada, ciljaj ${suggestedNextCompany}.`;
    summary = `${nextInvestment.label} već možeš da platiš, pa nema razloga da odlažeš gradnju.`;
    rationale = nextInvestment.reason;
    recommendationType = "build";
  } else if (nextInvestment?.kind === "build") {
    headline = "Sačuvaj novac za sledeću kompaniju. Ne troši ga sa strane.";
    summary = `Još nemaš dovoljno novca za: ${nextInvestment.label}.`;
    rationale = nextInvestment.reason;
    recommendationType = "build";
  } else if (needsCompanySlotForEcoExpansion && profile.availableSkillPoints > 0 && canAffordNextSkill) {
    headline = `Uloži sledeći poen za veštine u ${labelSkill(nextSkill.code)} ${nextSkill.level}.`;
    summary = `Imaš ${activeProfile.companies.length} firmi i za ekonomsku granu ti treba još mesta do 10 kompanija.`;
    rationale = "Sva mesta su ti popunjena, ali još nije vreme za ratnu granu. Prvo otključaj mesto za novu firmu.";
    recommendationType = "skill";
  } else if (needsCompanySlotForEcoExpansion) {
    headline = "Juri sledeći skill poen za broj kompanija.";
    summary = `Imaš ${activeProfile.companies.length}/${activeProfile.companyLimit} firmi i osnovni blok je gotov, ali za ekonomsku granu ti treba sledeće mesto na putu do 10.`;
    rationale = "Ne bih te još slao na ratnu automatizaciju. Prvo otključaj mesto za sledeću firmu.";
    recommendationType = "steady";
  } else if (nextInvestment?.kind === "upgrade") {
    headline = nextInvestment.affordableNow
      ? `Uradi sada: ${nextInvestment.label}.`
      : `Čuvaj novac za: ${nextInvestment.label}.`;
    summary = nextInvestment.affordableNow
      ? "Trenutno ti je najisplativije da novac pretvoriš u jaču automatizaciju."
      : "Do tada preskoči kupovine koje ti ne pomažu da platiš ovo unapređenje.";
    rationale = nextInvestment.reason;
    recommendationType = "upgrade";
  } else if (profile.availableSkillPoints > 0 && canAffordNextSkill) {
    headline = `Uloži sledeći poen za veštine u ${labelSkill(nextSkill.code)} ${nextSkill.level}.`;
    summary = nextSkillReason;
    rationale = "Ovaj poen ti odmah diže samostalni rad ili otvara mesto za firmu. Ratni skillovi još mogu da sačekaju.";
    recommendationType = "skill";
  }

  // Account-specific warnings first; the two generic reminders go last.
  const warnings: string[] = [];
  if (skillSavingTip) {
    warnings.push(skillSavingTip);
  }
  if (skillWarning) {
    warnings.push(skillWarning);
  }
  if (storageIssue) {
    warnings.push(storageIssue);
  }
  const investmentGap = describeInvestmentGap(nextInvestment);
  if (investmentGap) {
    warnings.push(investmentGap);
  }
  warnings.push(...setupWarnings);
  warnings.push(...contextualWarnings);
  warnings.push(
    "Bullets i food rano nemoj da čuvaš. Prodaj ih i ubaci novac u firme i unapređenja.",
    "Purple+ opremu iz loot boxeva prodaj direktno. Green i blue scrapuj.",
  );

  const improvementTips = buildImprovementTips({
    profile: activeProfile,
    disabledCompanyCount: profile.companies.filter((company) => company.disabledAt).length,
    rules,
    nextInvestment,
    setupWarnings,
    skillWarning,
    storageIssue,
    resourceFlow,
    companyEconomics,
  });

  const companyMilestones = buildCompanyMilestones(hasFullEcoEasterEgg ? profile.companies : activeProfile.companies);
  const followUp = buildFollowUp(companyMilestones, earlyChecklist, isBeginnerPlanComplete(profile));

  return {
    headline,
    summary,
    rationale,
    recommendationType,
    skillMove,
    nextSkill,
    nextSkillLabel: hasFullEcoEasterEgg
      ? "Početni plan je završen"
      : canRaiseNextSkill
        ? `${labelSkill(nextSkill.code)} ${nextSkill.level}`
        : "Ekonomske veštine su na maksimumu",
    nextSkillReason,
    skillRoadmap: profile.level <= 25 ? buildSkillRoadmap(activeProfile, nextSkill) : [],
    nextCompanyType: suggestedNextCompany,
    companyGoalText,
    companyMilestones,
    warPath: buildWarPath(activeProfile.companies),
    ecoPath: buildEcoPath(activeProfile.companies),
    warnings,
    quickRules: QUICK_RULES,
    nextInvestment,
    investmentReason: nextInvestment?.reason ?? null,
    alternativeInvestments,
    missionSignal,
    missionPriorityMode,
    missionBoard,
    progressSignals,
    setupWarnings,
    contextualWarnings,
    skillWarning,
    skillSavingTip,
    earlyChecklist,
    resourceFlow,
    companyEconomics,
    economySummary,
    improvementTips,
    followUp,
    economyAssumptions,
    selfWork,
    skillBalance,
    unlocks,
  };
}
