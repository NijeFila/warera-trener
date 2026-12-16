import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { wareraGet } = vi.hoisted(() => ({ wareraGet: vi.fn() }));
vi.mock("./client", () => ({ wareraGet }));

import { fetchProfile } from "./profile";

const SERBIA = "country-rs";
const KUWAIT = "country-kw";

function mockAccount({
  userCountry = SERBIA as string | null,
  regions = {} as Record<string, { country: string; initialCountry: string }>,
  companies = [] as Array<Record<string, unknown>>,
  skills = {} as Record<string, unknown>,
}) {
  wareraGet.mockImplementation(async (procedure: string, input: Record<string, string> | undefined) => {
    if (procedure === "search.searchAnything") return { userIds: ["user-1"] };
    if (procedure === "user.getUserById") {
      return { _id: "user-1", username: "Novajlija", country: userCountry, leveling: { level: 4 }, skills };
    }
    if (procedure === "company.getCompanies") return { items: companies.map((company) => company._id) };
    if (procedure === "company.getById") return companies.find((company) => company._id === input?.companyId);
    if (procedure === "region.getById") {
      const region = regions[input!.regionId];
      return { _id: input!.regionId, name: input!.regionId, ...region };
    }
    if (procedure === "country.getAllCountries") {
      return [
        { _id: SERBIA, name: "Serbia", code: "rs", taxes: { income: 7, market: 1, manager: 3 } },
        { _id: KUWAIT, name: "Kuwait", code: "kw", taxes: { income: 10 } },
      ];
    }
    throw new Error(`Unexpected procedure ${procedure}`);
  });
}

describe("fetchProfile", () => {
  let clock = Date.parse("2026-10-26T12:00:00.000Z");

  beforeEach(() => {
    wareraGet.mockReset();
    // Step past the five-minute country cache so each test sees its own countries.
    clock += 10 * 60 * 1000;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(clock);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps XP, account age, mission sets and disabled companies", async () => {
    wareraGet.mockImplementation(async (procedure: string) => {
      if (procedure === "search.searchAnything") return { userIds: ["veteran"] };
      if (procedure === "user.getUserById") {
        return {
          _id: "veteran",
          username: "Veteran",
          createdAt: "2026-01-20T11:15:43.288Z",
          leveling: { level: 54, xp: 150335, totalXp: 142130 },
          missions: {
            claimedAt: { daily: "2026-12-16T13:44:23.662Z" },
            generatedAt: { daily: "2026-12-16T00:00:51.014Z", weekly: "2026-12-14T00:00:18.240Z" },
          },
          skills: { companies: { value: 1, level: 0 } },
        };
      }
      if (procedure === "company.getCompanies") return { items: ["disabled-company"] };
      if (procedure === "company.getById") {
        return {
          _id: "disabled-company",
          user: "veteran",
          itemCode: "steel",
          disabledAt: "2026-12-07T12:09:16.762Z",
          activeUpgradeLevels: { automatedEngine: 7, storage: 1, breakRoom: 1 },
        };
      }
      if (procedure === "country.getAllCountries") return [];
      throw new Error(`Unexpected procedure ${procedure}`);
    });

    const profile = await fetchProfile("Veteran");

    expect(profile).toMatchObject({ level: 54, totalXp: 150335, lifetimeXp: 142130, createdAt: "2026-01-20T11:15:43.288Z" });
    expect(profile?.missionSets).toEqual({
      claimedAt: { daily: "2026-12-16T13:44:23.662Z" },
      generatedAt: { daily: "2026-12-16T00:00:51.014Z", weekly: "2026-12-14T00:00:18.240Z" },
    });
    expect(profile?.companies[0]).toMatchObject({ id: "disabled-company", disabledAt: "2026-12-07T12:09:16.762Z" });
  });

  it("follows the company list cursor", async () => {
    mockAccount({ companies: [{ _id: "a", itemCode: "iron" }, { _id: "b", itemCode: "steel" }] });
    const base = wareraGet.getMockImplementation()!;
    wareraGet.mockImplementation(async (procedure: string, input: Record<string, string> | undefined) => {
      if (procedure === "company.getCompanies") {
        return input?.cursor === "page-2" ? { items: ["b"] } : { items: ["a"], nextCursor: "page-2" };
      }
      return base(procedure, input);
    });

    const profile = await fetchProfile("Novajlija");

    expect(profile!.companies.map((company) => company.id)).toEqual(["a", "b"]);
    expect(wareraGet).toHaveBeenCalledWith("company.getCompanies", { userId: "user-1", perPage: 100, cursor: "page-2" }, expect.anything());
  });

  it("marks a company home when its region's original country is the player's citizenship", async () => {
    mockAccount({
      regions: {
        "western-serbia": { country: "country-other", initialCountry: SERBIA },
        kuwait: { country: KUWAIT, initialCountry: KUWAIT },
      },
      companies: [
        { _id: "home", itemCode: "iron", region: "western-serbia", freeMoves: 0 },
        { _id: "abroad", itemCode: "limestone", region: "kuwait", freeMoves: 1 },
      ],
    });

    const profile = await fetchProfile("Novajlija");
    const [home, abroad] = profile!.companies;

    expect(home).toMatchObject({ isHomeCoreRegion: true, isRegionOccupied: true, freeMoves: 0, incomeTaxPercent: null });
    expect(abroad).toMatchObject({ isHomeCoreRegion: false, isRegionOccupied: false, freeMoves: 1, incomeTaxPercent: 10 });
    expect(home).not.toHaveProperty("productionBonusEstimate");
  });

  it("cannot tell home from abroad for a player without citizenship", async () => {
    mockAccount({
      userCountry: null,
      regions: { kuwait: { country: KUWAIT, initialCountry: KUWAIT } },
      companies: [{ _id: "abroad", itemCode: "limestone", region: "kuwait" }],
    });

    const profile = await fetchProfile("Novajlija");

    expect(profile!.companies[0]).toMatchObject({ isHomeCoreRegion: null, freeMoves: 0 });
    expect(profile).toMatchObject({ incomeTaxPercent: null, managerTaxPercent: null });
  });

  it("reads skills, strategic bonuses, the Management total and the citizenship taxes", async () => {
    mockAccount({
      skills: {
        energy: { level: 4, value: 140, total: 150, strategic: 10, currentBarValue: 140, hourlyBarRegen: 15 },
        production: { level: 5, value: 45, total: 45, currentBarValue: 10, hourlyBarRegen: 4.5 },
        companies: { level: 1, value: 3, total: 3 },
        management: { level: 2, value: 3, total: 4, strategic: 1 },
      },
    });

    const profile = await fetchProfile("Novajlija");

    expect(profile!.skills).toEqual({ production: 5, energy: 4, companies: 1, management: 2 });
    expect(profile).toMatchObject({ managementValue: 4, companyLimit: 3, incomeTaxPercent: 7, managerTaxPercent: 3 });
    expect(profile!.strategicBonus).toEqual({ production: 0, energy: 10, management: 1 });
    expect(profile!.workCapacity).toMatchObject({ productionPerAction: 45, energyMax: 150, energyCurrent: 140, energyRegenPerHour: 15 });
  });

  it("falls back to level + 1 for Management when the value is missing", async () => {
    mockAccount({ skills: { management: { level: 4 } } });

    const profile = await fetchProfile("Novajlija");

    expect(profile!.managementValue).toBe(5);
  });

  it("does not request party data", async () => {
    mockAccount({
      regions: { kuwait: { country: KUWAIT, initialCountry: KUWAIT } },
      companies: [{ _id: "abroad", itemCode: "limestone", region: "kuwait" }],
    });

    await fetchProfile("Novajlija");

    expect(wareraGet.mock.calls.some(([procedure]) => procedure === "party.getById")).toBe(false);
  });
});
