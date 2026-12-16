export type ItemCode =
  | "limestone"
  | "concrete"
  | "iron"
  | "steel"
  | "lightAmmo"
  | "ammo"
  | "heavyAmmo"
  | "grain"
  | "bread"
  | "livestock"
  | "steak"
  | "fish"
  | "cookedFish"
  | "lead"
  | "petroleum"
  | "oil"
  | "wood"
  | "paper"
  | "coca"
  | "cocain"
  | "scraps"
  | "case1"
  | "case2";

export interface PriceMap {
  [key: string]: number;
}

export interface SearchResponse {
  userIds?: string[];
}

export interface UserSearchPreview {
  userId: string;
  username: string;
  level: number;
  avatarUrl: string | null;
  countryId: string | null;
  countryName: string | null;
  countryCode: string | null;
}

export interface RawUserSkill {
  level?: number;
  value?: number;
  total?: number;
  /** Bonus from the strategic resources held by the player's country or alliance. */
  strategic?: number;
  mastery?: number;
  currentBarValue?: number;
  hourlyBarRegen?: number;
}

export interface RawUser {
  _id: string;
  username: string;
  avatarUrl?: string | null;
  country?: string | null;
  company?: string | null;
  createdAt?: string;
  leveling?: {
    level?: number;
    totalXp?: number;
    xp?: number;
    dailyXpLeft?: number;
    availableSkillPoints?: number;
    spentSkillPoints?: number;
    freeReset?: number;
  };
  skills?: Record<string, RawUserSkill | undefined>;
  missions?: {
    claimedCount?: number;
    totalXpClaimed?: number;
    rerolledDailyMissions?: number;
    rerolledWeeklyMissions?: number;
    claimedAt?: Partial<Record<MissionPeriod, string>>;
    generatedAt?: Partial<Record<MissionPeriod, string>>;
  };
  dates?: {
    lastDailyCalendarClaimedAt?: string | null;
    lastWorkAt?: string | null;
  };
  stats?: {
    worksCount?: number;
    milestoneTiersClaimed?: number;
    milestoneXpClaimed?: number;
    dailyRewardStreak?: number;
    dailyRewardBestStreak?: number;
    wealth?: {
      companies?: number;
      items?: number;
      money?: number;
      equipments?: number;
      weapons?: number;
      total?: number;
    };
  };
}

export interface RawCompanyList {
  items?: Array<string | { _id?: string }>;
  nextCursor?: string | null;
}

export interface RawCompany {
  _id: string;
  user: string;
  region?: string;
  itemCode: string;
  isFull?: boolean;
  name?: string;
  production?: number;
  concreteInvested?: number;
  estimatedValue?: number;
  disabledAt?: string | null;
  freeMoves?: number;
  activeUpgradeLevels?: {
    storage?: number;
    automatedEngine?: number;
    breakRoom?: number;
  };
}

export interface RawRegion {
  _id: string;
  name: string;
  mainCity?: string;
  /** Current owner. */
  country?: string;
  /** Original owner: the country this region is a core region of. */
  initialCountry?: string;
  countryCode?: string;
  isCapital?: boolean;
  isLinkedToCapital?: boolean;
  biome?: string;
}

export interface RawCountry {
  _id: string;
  name: string;
  code: string;
  taxes?: {
    /** Taken from employee wages. */
    income?: number;
    market?: number;
    /** Taken from manager pay. */
    manager?: number;
  };
}

export type MissionPeriod = "daily" | "weekly" | "monthly" | "starting";

export interface MissionPeriodReward {
  xp?: number;
  xpWhenFinished?: number;
  cases?: number;
  money?: number;
}

export interface GameConfigResponse {
  user: {
    dailyXp: number;
    xpPerAction?: number;
    energyCostPerAction?: number;
    /** Older daily calendar shape, read when present. */
    dailyCalendar?: {
      rewards?: Array<{ xp?: number }>;
    };
    /** Daily claim config. The streak calendar is not in the game config. */
    dailyReward?: {
      xp?: number;
      money?: number;
      case1?: number;
    };
    marketMinLevel: number;
    featureUnlockLevels?: Partial<Record<FeatureUnlock, number>>;
    donationMinLevel?: number;
    chatMinLevel?: number;
    activeCitizenMinLevel?: number;
  };
  mission?: {
    reward?: Partial<Record<MissionPeriod, MissionPeriodReward>>;
    rerollMissionCost?: Record<string, number>;
  };
  company: {
    constructionCostIncreasePerCompany: number;
  };
  upgradesConfig: {
    automatedEngine: {
      levels: Record<string, { level: number; steelCost: number; constructionPointsCost: number; stats: { dailyProd: number } }>;
    };
    storage: {
      levels: Record<string, { level: number; steelCost: number; constructionPointsCost: number; stats: { maxProduction: number } }>;
    };
    /** Employee slots per company: 1/2/3 for 0/20/80 steel. */
    breakRoom?: {
      levels: Record<string, { level: number; steelCost: number; stats: { maxWorkers: number } }>;
    };
  };
  skills: {
    companies: {
      levels: Record<string, { value: number; unlockAtLevel: number }>;
    };
    production: {
      levels: Record<string, { value: number }>;
    };
    energy: {
      levels: Record<string, { value: number }>;
    };
    management?: {
      levels: Record<string, { value: number }>;
    };
  };
  items: Record<
    string,
    {
      code: string;
      type: string;
      productionPoints?: number;
      productionNeeds?: Record<string, number>;
      isTradable?: boolean;
    }
  >;
}

export interface GameDatesResponse {
  nextDayAt: string;
  nextRegenAt: string;
  previousDayAt: string;
  nextCongressElectionsAt: string;
  nextPresidentialElectionsAt: string;
  nextMonthAt: string;
  dailyMissionRegenAt: string;
  weeklyMissionRegenAt: string;
  monthlyMissionRegenAt?: string;
}

export interface PlayerCompany {
  id: string;
  name: string;
  itemCode: string;
  regionId: string | null;
  regionName: string | null;
  regionCountryId: string | null;
  regionCountryName: string | null;
  regionCountryCode: string | null;
  isCapitalRegion: boolean;
  isLinkedToCapital: boolean;
  aeLevel: number;
  storageLevel: number;
  breakRoomLevel: number;
  stock: number;
  storageCapacity: number | null;
  isStorageFull: boolean;
  disabledAt?: string | null;
  /**
   * The region is a core region of the player's own country, which gives employees +5%.
   * Null when the player has no citizenship or the region is unknown.
   */
  isHomeCoreRegion: boolean | null;
  /** Someone other than the region's original country holds it right now. */
  isRegionOccupied: boolean;
  /** Income tax of the country holding the region, which this company's employees pay. */
  incomeTaxPercent: number | null;
  freeMoves: number;
}

export interface PlayerProfile {
  userId: string;
  username: string;
  avatarUrl: string | null;
  employerCompanyId: string | null;
  countryId: string | null;
  countryName: string | null;
  countryCode: string | null;
  marketTaxPercent: number | null;
  /** Citizenship country's income tax. Employees pay the tax of the country holding their company's region. */
  incomeTaxPercent: number | null;
  managerTaxPercent: number | null;
  level: number;
  totalXp: number;
  lifetimeXp?: number;
  dailyXpLeft: number;
  /** ISO date the account was created, when WarEra returns it. */
  createdAt: string | null;
  missionSets: MissionSetState;
  progression: {
    missionsClaimed: number;
    missionXpClaimed: number;
    milestoneTiersClaimed: number;
    milestoneXpClaimed: number;
    dailyRewardStreak: number;
    dailyRewardBestStreak: number;
    lastDailyRewardClaimedAt: string | null;
    worksCount: number;
  };
  money: number;
  wealth: {
    companies: number;
    items: number;
    money: number;
    equipments: number;
    weapons: number;
    total: number;
  };
  availableSkillPoints: number;
  spentSkillPoints: number;
  freeSkillResets: number;
  companyLimit: number;
  /** Skill levels (0-10), not the game values behind them. */
  skills: {
    production: number;
    energy: number;
    companies: number;
    management: number;
  };
  /** Management points, strategic bonus included: +2% employee output each, and the unit of manager pay. */
  managementValue: number;
  /** Skill points added by the strategic resources of the player's country or alliance. */
  strategicBonus: {
    production: number;
    energy: number;
    management: number;
  };
  workCapacity: {
    productionPerAction: number;
    energyMax: number;
    energyCurrent: number;
    energyRegenPerHour: number;
  };
  warSkills: {
    attack: number;
    criticalChance: number;
    criticalDamages: number;
    precision: number;
    dodge: number;
    lootChance: number;
  };
  companies: PlayerCompany[];
}

/** When each mission set's completion reward was last claimed, and when the current set started. */
export interface MissionSetState {
  claimedAt: Partial<Record<MissionPeriod, string>>;
  generatedAt: Partial<Record<MissionPeriod, string>>;
}

export type FeatureUnlock =
  | "market"
  | "managerJob"
  | "mu"
  | "party"
  | "produceAll"
  | "craft"
  | "openAllCases"
  | "bulkDismantle"
  | "workforceChart"
  | "fightSkills";

/**
 * `managerOffer.getWageStats`: the band manager offers must sit in. Each figure is hourly pay at
 * the full 11 Management points; an offer pays its per-point rate times the manager's points.
 */
export interface ManagerWageStats {
  allowedRange: { min: number; max: number; average: number } | null;
}

/** One employee as `employee.getCompanyRoster` returns it. Needs an API key. */
export interface RawEmployee {
  _id: string;
  name?: string;
  company?: string;
  wage?: number;
  retireInDays?: number;
  companyDisabled?: boolean;
  /** Hourly output in PP and hourly wage, bonuses included. */
  estimate?: { production?: number; wage?: number; itemCode?: string };
  happinessBreakdown?: { value?: number; quitChance?: number };
  toolStatus?: { isBroken?: boolean; bonusPercent?: number } | null;
  toolItem?: { state?: number; maxState?: number } | null;
}

export interface RawCompanyRoster {
  employees?: RawEmployee[];
  hourly?: { production?: number; wageCost?: number; managerCost?: number; cap?: number };
}
