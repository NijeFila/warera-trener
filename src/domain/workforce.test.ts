import { describe, expect, it } from "vitest";
import type { PlayerCompany, RawCompanyRoster, RawEmployee } from "../api/warera/types";
import { summarizeWorkforce } from "./workforce";

const PP = 0.1;

function company(id: string, overrides: Partial<PlayerCompany> = {}): PlayerCompany {
  return {
    id,
    name: id,
    itemCode: "iron",
    regionId: null,
    regionName: null,
    regionCountryId: null,
    regionCountryName: null,
    regionCountryCode: null,
    isCapitalRegion: false,
    isLinkedToCapital: false,
    aeLevel: 4,
    storageLevel: 1,
    breakRoomLevel: 2,
    stock: 0,
    storageCapacity: null,
    isStorageFull: false,
    disabledAt: null,
    isHomeCoreRegion: true,
    isRegionOccupied: false,
    incomeTaxPercent: null,
    freeMoves: 0,
    ...overrides,
  };
}

function employee(id: string, overrides: Partial<RawEmployee> = {}): RawEmployee {
  return {
    _id: id,
    name: `Radnik ${id}`,
    wage: 0.1,
    retireInDays: 30,
    companyDisabled: false,
    estimate: { production: 2, wage: 0.1, itemCode: "iron" },
    happinessBreakdown: { value: 55, quitChance: 0 },
    toolStatus: { isBroken: false, bonusPercent: 15 },
    toolItem: { state: 80, maxState: 100 },
    ...overrides,
  };
}

function roster(employees: RawEmployee[], cap = 2): RawCompanyRoster {
  return {
    employees,
    hourly: {
      production: employees.reduce((sum, item) => sum + (item.estimate?.production ?? 0), 0),
      wageCost: employees.reduce((sum, item) => sum + (item.companyDisabled ? 0 : (item.wage ?? 0)), 0),
      managerCost: 0,
      cap,
    },
  };
}

describe("summarizeWorkforce", () => {
  it("totals output, wages and net value per day for enabled companies", () => {
    const summary = summarizeWorkforce(
      [{ company: company("a"), roster: roster([employee("1"), employee("2")]) }],
      PP,
    );

    expect(summary.employeeCount).toBe(2);
    expect(summary.slots).toBe(2);
    expect(summary.ppPerDay).toBeCloseTo(96);
    expect(summary.wagesPerDay).toBeCloseTo(4.8);
    expect(summary.netPerDay).toBeCloseTo(4.8);
    expect(summary.issues).toEqual([]);
  });

  it("lists problems most urgent first", () => {
    const summary = summarizeWorkforce(
      [
        {
          company: company("a"),
          roster: roster([
            employee("worn", { toolItem: { state: 6, maxState: 100 } }),
            employee("broken", { toolStatus: { isBroken: true, bonusPercent: 0 } }),
            employee("leaving", { happinessBreakdown: { value: 24, quitChance: 3 } }),
            employee("old", { retireInDays: 2 }),
          ], 3),
        },
      ],
      PP,
    );

    expect(summary.issues.map((issue) => issue.kind)).toEqual(["brokenTool", "quitRisk", "retiring", "toolWearing"]);
    expect(summary.issues[0]).toMatchObject({ employees: ["Radnik broken"], companies: ["a"] });
  });

  it("reports idle employees of all disabled companies as one problem", () => {
    const summary = summarizeWorkforce(
      [
        {
          company: company("off", { disabledAt: "2026-12-07T12:09:16.762Z" }),
          roster: roster([
            employee("1", { companyDisabled: true, estimate: { production: 0, wage: 0.2 }, retireInDays: 1 }),
            employee("2", { companyDisabled: true, estimate: { production: 0, wage: 0.2 } }),
          ]),
        },
        {
          company: company("off2", { disabledAt: "2026-12-07T12:09:16.762Z" }),
          roster: roster([employee("3", { companyDisabled: true, estimate: { production: 0, wage: 0.2 } })]),
        },
      ],
      PP,
    );

    expect(summary.issues).toEqual([
      expect.objectContaining({ kind: "idle", companies: ["off", "off2"], employees: ["Radnik 1", "Radnik 2", "Radnik 3"], count: 3 }),
    ]);
    expect(summary.employeeCount).toBe(3);
    expect(summary.wagesPerDay).toBe(0);
    expect(summary.companies[0]).toMatchObject({ isDisabled: true, netPerDay: 0 });
  });

  it("flags an employee whose wage is worth more than their output", () => {
    const summary = summarizeWorkforce(
      [{ company: company("a"), roster: roster([employee("1", { wage: 0.3, estimate: { production: 1, wage: 0.3 } })], 1) }],
      PP,
    );

    expect(summary.issues).toEqual([expect.objectContaining({ kind: "losingMoney", employees: ["Radnik 1"] })]);
  });

  it("counts open slots on enabled companies", () => {
    const summary = summarizeWorkforce(
      [
        { company: company("a"), roster: roster([employee("1")], 3) },
        { company: company("b"), roster: roster([], 1) },
      ],
      PP,
    );

    expect(summary.slots).toBe(4);
    expect(summary.issues).toEqual([expect.objectContaining({ kind: "openSlots", count: 3 })]);
  });

  it("values output only when the PP price is known", () => {
    const summary = summarizeWorkforce([{ company: company("a"), roster: roster([employee("1")], 1) }], null);

    expect(summary.netPerDay).toBeNull();
    expect(summary.issues).toEqual([]);
  });
});
