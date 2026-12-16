import { describe, expect, it } from "vitest";
import type { GameConfigResponse, PlayerCompany, PlayerProfile } from "../api/warera/types";
import { employeeBaseDay, employeeOutlook, employeeSlots, taxHappinessCost } from "./employees";

const rules = {
  upgradesConfig: {
    breakRoom: {
      levels: {
        "1": { level: 1, steelCost: 0, stats: { maxWorkers: 1 } },
        "2": { level: 2, steelCost: 20, stats: { maxWorkers: 2 } },
        "3": { level: 3, steelCost: 80, stats: { maxWorkers: 3 } },
      },
    },
  },
} as unknown as GameConfigResponse;

function company(overrides: Partial<PlayerCompany>): PlayerCompany {
  return {
    id: "c",
    name: "Firma",
    itemCode: "iron",
    breakRoomLevel: 1,
    isHomeCoreRegion: true,
    isRegionOccupied: false,
    freeMoves: 0,
    disabledAt: null,
    ...overrides,
  } as PlayerCompany;
}

function profile(companies: PlayerCompany[], extra: Partial<PlayerProfile> = {}): PlayerProfile {
  return { companies, managementValue: 1, incomeTaxPercent: 7, ...extra } as PlayerProfile;
}

describe("employees", () => {
  it("reads slots from the break room config, falling back to the level", () => {
    expect(employeeSlots(3, rules)).toBe(3);
    expect(employeeSlots(2, { upgradesConfig: {} } as unknown as GameConfigResponse)).toBe(2);
  });

  it("totals slots, lists companies abroad and the ones that can move for free", () => {
    const outlook = employeeOutlook(
      profile([
        company({ id: "a", breakRoomLevel: 2 }),
        company({ id: "b", isHomeCoreRegion: false, freeMoves: 1 }),
        company({ id: "c", isHomeCoreRegion: false, freeMoves: 0 }),
        company({ id: "d", isHomeCoreRegion: null }),
        company({ id: "off", breakRoomLevel: 3, disabledAt: "2026-10-01T00:00:00.000Z" }),
      ]),
      rules,
    );

    expect(outlook.totalSlots).toBe(5);
    expect(outlook.companiesAbroad.map((item) => item.id)).toEqual(["b", "c"]);
    expect(outlook.abroadWithFreeMove).toBe(1);
    expect(outlook.companiesWithUnknownHome).toBe(1);
  });

  it("costs employees tax squared over 60 in happiness", () => {
    expect(taxHappinessCost(10)).toBe(1.67);
    expect(taxHappinessCost(20)).toBe(6.67);
    expect(taxHappinessCost(30)).toBe(15);
    expect(taxHappinessCost(0)).toBe(0);
  });

  it("charges employees the tax of the country holding each company's region", () => {
    const outlook = employeeOutlook(
      profile(
        [
          company({ id: "a", regionCountryId: "hr", regionCountryName: "Croatia", incomeTaxPercent: 20 }),
          company({ id: "b", regionCountryId: "rs", regionCountryName: "Serbia", incomeTaxPercent: 15 }),
          company({ id: "c", regionCountryId: "hr", regionCountryName: "Croatia", incomeTaxPercent: 20 }),
          company({ id: "d", incomeTaxPercent: null }),
        ],
        { managementValue: 3, incomeTaxPercent: 17 },
      ),
      rules,
    );
    expect(outlook.taxes).toEqual([
      { countryName: "Croatia", incomeTaxPercent: 20, happinessCost: 6.67, companyCount: 2 },
      { countryName: "Serbia", incomeTaxPercent: 15, happinessCost: 3.75, companyCount: 1 },
    ]);
    expect(outlook.managementBonusPercent).toBe(6);
  });

  it("points the next break room at the company with the fewest slots", () => {
    const outlook = employeeOutlook(
      profile([company({ id: "a", name: "Gvožđe", breakRoomLevel: 2, aeLevel: 6 }), company({ id: "b", name: "Čelik", breakRoomLevel: 1, aeLevel: 4 })]),
      rules,
    );
    expect(outlook.nextBreakRoom).toEqual({ companyId: "b", companyName: "Čelik", toLevel: 2, steelCost: 20 });

    const maxed = employeeOutlook(profile([company({ breakRoomLevel: 3, aeLevel: 7 })]), rules);
    expect(maxed.nextBreakRoom).toBeNull();
  });

  it("holds break rooms back until the plan's automation thresholds", () => {
    // Break room 2 from automation 4, break room 3 from automation 6.
    expect(employeeOutlook(profile([company({ breakRoomLevel: 1, aeLevel: 3 })]), rules).nextBreakRoom).toBeNull();
    expect(employeeOutlook(profile([company({ breakRoomLevel: 1, aeLevel: 4 })]), rules).nextBreakRoom?.toLevel).toBe(2);
    expect(employeeOutlook(profile([company({ breakRoomLevel: 2, aeLevel: 5 })]), rules).nextBreakRoom).toBeNull();
    expect(employeeOutlook(profile([company({ breakRoomLevel: 2, aeLevel: 6 })]), rules).nextBreakRoom?.toLevel).toBe(3);
  });

  it("prices an employee's base day: output and wage at expectation 1", () => {
    const day = employeeBaseDay(3, 0.1);
    expect(day.ppPerDay).toBe(18);
    expect(day.wagePerDay).toBeCloseTo(1.8);
  });
});
