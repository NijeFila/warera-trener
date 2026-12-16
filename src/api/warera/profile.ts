import { wareraGet } from "./client";
import type {
  PlayerCompany,
  PlayerProfile,
  RawCompany,
  RawCompanyList,
  RawCountry,
  RawRegion,
  RawUser,
  RawUserSkill,
  SearchResponse,
  UserSearchPreview,
} from "./types";

const STABLE_DATA_TTL_MS = 5 * 60 * 1000;
const countryByIdCache = new Map<string, { value: RawCountry; expiresAt: number }>();
let allCountriesCache: { value: RawCountry[]; expiresAt: number } | null = null;

function trimStableCache<T>(cache: Map<string, T>) {
  while (cache.size > 250) cache.delete(cache.keys().next().value!);
}

async function fetchUserById(userId: string, signal?: AbortSignal) {
  return wareraGet<RawUser>("user.getUserById", { userId }, { signal });
}

async function fetchCompanyById(companyId: string, signal?: AbortSignal) {
  return wareraGet<RawCompany>("company.getById", { companyId }, { signal });
}

async function fetchRegionById(regionId: string, signal?: AbortSignal) {
  return wareraGet<RawRegion>("region.getById", { regionId }, { signal });
}

async function fetchCountryById(countryId: string, signal?: AbortSignal) {
  const cached = countryByIdCache.get(countryId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  const value = await wareraGet<RawCountry>("country.getCountryById", { countryId }, { signal });
  countryByIdCache.set(countryId, { value, expiresAt: Date.now() + STABLE_DATA_TTL_MS });
  trimStableCache(countryByIdCache);
  return value;
}

async function fetchAllCountries(signal?: AbortSignal) {
  if (allCountriesCache && allCountriesCache.expiresAt > Date.now()) return allCountriesCache.value;
  const value = await wareraGet<RawCountry[]>("country.getAllCountries", undefined, { signal });
  allCountriesCache = { value, expiresAt: Date.now() + STABLE_DATA_TTL_MS };
  value.forEach((country) => countryByIdCache.set(country._id, { value: country, expiresAt: allCountriesCache!.expiresAt }));
  trimStableCache(countryByIdCache);
  return value;
}

async function searchUserIds(username: string, signal?: AbortSignal) {
  const search = await wareraGet<SearchResponse>("search.searchAnything", { searchText: username.trim() }, { signal });
  return search.userIds ?? [];
}

async function searchExactUser(username: string, signal?: AbortSignal): Promise<RawUser | null> {
  const ids = await searchUserIds(username, signal);

  for (const id of ids) {
    const user = await fetchUserById(id, signal);
    if (user.username.toLowerCase() === username.toLowerCase()) {
      return user;
    }
  }

  return null;
}

function companyIdsFromList(list: RawCompanyList) {
  return (list.items ?? [])
    .map((item) => (typeof item === "string" ? item : item._id))
    .filter((item): item is string => Boolean(item));
}

const COMPANY_PAGE_SIZE = 100;
const MAX_COMPANY_PAGES = 10;

async function fetchCompanyIds(userId: string, signal?: AbortSignal) {
  const ids: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_COMPANY_PAGES; page += 1) {
    const list = await wareraGet<RawCompanyList>(
      "company.getCompanies",
      { userId, perPage: COMPANY_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
      { signal },
    );
    ids.push(...companyIdsFromList(list));
    if (!list.nextCursor) break;
    cursor = list.nextCursor;
  }
  return [...new Set(ids)];
}

function skillTotal(skill: RawUserSkill | undefined) {
  return skill?.total ?? skill?.value ?? 0;
}

export async function searchUsers(username: string, signal?: AbortSignal): Promise<UserSearchPreview[]> {
  const trimmed = username.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const ids = await searchUserIds(trimmed, signal);
  const users = await Promise.all(ids.slice(0, 4).map((id) => fetchUserById(id, signal)));
  const countryCache = new Map<string, RawCountry | null>();
  const previews: UserSearchPreview[] = [];

  for (const user of users) {
    let countryName: string | null = null;
    let countryCode: string | null = null;

    if (user.country) {
      if (!countryCache.has(user.country)) {
        try {
          countryCache.set(user.country, await fetchCountryById(user.country, signal));
        } catch {
          countryCache.set(user.country, null);
        }
      }

      const country = countryCache.get(user.country);
      countryName = country?.name ?? null;
      countryCode = country?.code ?? null;
    }

    previews.push({
      userId: user._id,
      username: user.username,
      level: user.leveling?.level ?? 0,
      avatarUrl: user.avatarUrl ?? null,
      countryId: user.country ?? null,
      countryName,
      countryCode,
    });
  }

  return previews;
}

export async function fetchProfile(username: string, signal?: AbortSignal): Promise<PlayerProfile | null> {
  const trimmed = username.trim();
  if (!trimmed) {
    return null;
  }

  const user = await searchExactUser(trimmed, signal);
  if (!user) {
    return null;
  }

  const companyIds = await fetchCompanyIds(user._id, signal);
  const companiesRaw = await Promise.all(companyIds.map((companyId) => fetchCompanyById(companyId, signal)));
  const regionIds = [...new Set(companiesRaw.map((company) => company.region).filter((value): value is string => Boolean(value)))];
  const regions = new Map<string, RawRegion>();

  await Promise.all(regionIds.map(async (regionId) => {
    const region = await fetchRegionById(regionId, signal);
    regions.set(regionId, region);
  }));

  const allCountries = await fetchAllCountries(signal);
  const countryMap = new Map(allCountries.map((country) => [country._id, country]));
  const citizenship = user.country ? (countryMap.get(user.country) ?? null) : null;

  const companies: PlayerCompany[] = companiesRaw.map((company) => {
    const region = company.region ? regions.get(company.region) : undefined;
    const regionCountry = region?.country ? countryMap.get(region.country) : undefined;
    const originalCountry = region?.initialCountry ?? region?.country ?? null;

    return {
      id: company._id,
      name: company.name ?? "Kompanija",
      itemCode: company.itemCode,
      regionId: company.region ?? null,
      regionName: region?.name ?? null,
      regionCountryId: region?.country ?? null,
      regionCountryName: regionCountry?.name ?? null,
      regionCountryCode: region?.countryCode ?? null,
      isCapitalRegion: Boolean(region?.isCapital),
      isLinkedToCapital: region?.isLinkedToCapital ?? false,
      aeLevel: company.activeUpgradeLevels?.automatedEngine ?? 1,
      storageLevel: company.activeUpgradeLevels?.storage ?? 1,
      breakRoomLevel: company.activeUpgradeLevels?.breakRoom ?? 1,
      stock: company.production ?? 0,
      storageCapacity: null,
      isStorageFull: company.isFull ?? false,
      disabledAt: company.disabledAt ?? null,
      isHomeCoreRegion: user.country && originalCountry ? originalCountry === user.country : null,
      isRegionOccupied: Boolean(region?.initialCountry && region.country && region.initialCountry !== region.country),
      incomeTaxPercent: regionCountry?.taxes?.income ?? null,
      freeMoves: Math.max(0, company.freeMoves ?? 0),
    };
  });

  const skills = user.skills ?? {};
  const managementLevel = skills.management?.level ?? 0;
  return {
    userId: user._id,
    username: user.username,
    avatarUrl: user.avatarUrl ?? null,
    employerCompanyId: user.company ?? null,
    countryId: user.country ?? null,
    countryName: citizenship?.name ?? null,
    countryCode: citizenship?.code ?? null,
    marketTaxPercent: citizenship?.taxes?.market ?? null,
    incomeTaxPercent: citizenship?.taxes?.income ?? null,
    managerTaxPercent: citizenship?.taxes?.manager ?? null,
    level: user.leveling?.level ?? 0,
    totalXp: user.leveling?.xp ?? user.leveling?.totalXp ?? 0,
    lifetimeXp: user.leveling?.totalXp ?? user.leveling?.xp ?? 0,
    dailyXpLeft: user.leveling?.dailyXpLeft ?? 0,
    createdAt: user.createdAt ?? null,
    missionSets: {
      claimedAt: user.missions?.claimedAt ?? {},
      generatedAt: user.missions?.generatedAt ?? {},
    },
    progression: {
      missionsClaimed: user.missions?.claimedCount ?? 0,
      missionXpClaimed: user.missions?.totalXpClaimed ?? 0,
      milestoneTiersClaimed: user.stats?.milestoneTiersClaimed ?? 0,
      milestoneXpClaimed: user.stats?.milestoneXpClaimed ?? 0,
      dailyRewardStreak: user.stats?.dailyRewardStreak ?? 0,
      dailyRewardBestStreak: user.stats?.dailyRewardBestStreak ?? 0,
      lastDailyRewardClaimedAt: user.dates?.lastDailyCalendarClaimedAt ?? null,
      worksCount: user.stats?.worksCount ?? 0,
    },
    money: user.stats?.wealth?.money ?? 0,
    wealth: {
      companies: user.stats?.wealth?.companies ?? 0,
      items: user.stats?.wealth?.items ?? 0,
      money: user.stats?.wealth?.money ?? 0,
      equipments: user.stats?.wealth?.equipments ?? 0,
      weapons: user.stats?.wealth?.weapons ?? 0,
      total: user.stats?.wealth?.total ?? user.stats?.wealth?.money ?? 0,
    },
    availableSkillPoints: user.leveling?.availableSkillPoints ?? 0,
    spentSkillPoints: user.leveling?.spentSkillPoints ?? 0,
    freeSkillResets: user.leveling?.freeReset ?? 0,
    companyLimit: skills.companies?.total ?? skills.companies?.value ?? companies.length,
    skills: {
      production: skills.production?.level ?? 0,
      energy: skills.energy?.level ?? 0,
      companies: skills.companies?.level ?? 0,
      management: managementLevel,
    },
    managementValue: skills.management?.total ?? skills.management?.value ?? managementLevel + 1,
    strategicBonus: {
      production: skills.production?.strategic ?? 0,
      energy: skills.energy?.strategic ?? 0,
      management: skills.management?.strategic ?? 0,
    },
    workCapacity: {
      productionPerAction: skillTotal(skills.production),
      energyMax: skillTotal(skills.energy),
      energyCurrent: skills.energy?.currentBarValue ?? 0,
      energyRegenPerHour: skills.energy?.hourlyBarRegen ?? skillTotal(skills.energy) * 0.1,
    },
    warSkills: {
      attack: skills.attack?.level ?? 0,
      criticalChance: skills.criticalChance?.level ?? 0,
      criticalDamages: skills.criticalDamages?.level ?? 0,
      precision: skills.precision?.level ?? 0,
      dodge: skills.dodge?.level ?? 0,
      lootChance: skills.lootChance?.level ?? 0,
    },
    companies,
  };
}
