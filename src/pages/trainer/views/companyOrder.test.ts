import { describe, expect, it } from "vitest";
import { COMPANY_SORT_LABELS, companyFilterProducts, filterCompanies, needsAttention, orderCompanies, sortCompanies } from "./companyOrder";
import type { CompanyEconomyRow } from "../../../domain/trainer/recommend";
import type { PlayerCompany } from "../../../api/warera/types";

function company(overrides: Partial<PlayerCompany> = {}): PlayerCompany {
  return {
    id: "healthy",
    name: "Zdrava firma",
    itemCode: "iron",
    disabledAt: null,
    isStorageFull: false,
    isHomeCoreRegion: true,
    isRegionOccupied: false,
    incomeTaxPercent: null,
    freeMoves: 0,
    ...overrides,
  } as PlayerCompany;
}

describe("needsAttention", () => {
  it("flags a disabled company", () => {
    expect(needsAttention(company({ disabledAt: "2026-08-16T00:00:00.000Z" }))).toBe(true);
  });

  it("flags a company whose storage is full", () => {
    expect(needsAttention(company({ isStorageFull: true }))).toBe(true);
  });

  it("flags a company outside a core region of the player's country", () => {
    expect(needsAttention(company({ isHomeCoreRegion: false }))).toBe(true);
  });

  it("does not flag a company whose home status is unknown", () => {
    expect(needsAttention(company({ isHomeCoreRegion: null }))).toBe(false);
  });

  it("does not flag an otherwise healthy company", () => {
    expect(needsAttention(company())).toBe(false);
  });
});

describe("orderCompanies", () => {
  it("sorts a disabled company ahead of a healthy one", () => {
    const healthy = company({ id: "healthy" });
    const disabled = company({ id: "disabled", disabledAt: "2026-08-16T00:00:00.000Z" });
    expect(orderCompanies([healthy, disabled]).map((c) => c.id)).toEqual(["disabled", "healthy"]);
  });

  it("sorts a storage-full company ahead of a healthy one", () => {
    const healthy = company({ id: "healthy" });
    const full = company({ id: "full", isStorageFull: true });
    expect(orderCompanies([healthy, full]).map((c) => c.id)).toEqual(["full", "healthy"]);
  });

  it("sorts a company abroad ahead of a healthy one", () => {
    const healthy = company({ id: "healthy" });
    const abroad = company({ id: "abroad", isHomeCoreRegion: false });
    expect(orderCompanies([healthy, abroad]).map((c) => c.id)).toEqual(["abroad", "healthy"]);
  });

  it("preserves relative order when no company needs attention", () => {
    const first = company({ id: "first" });
    const second = company({ id: "second" });
    const third = company({ id: "third" });
    expect(orderCompanies([first, second, third]).map((c) => c.id)).toEqual(["first", "second", "third"]);
  });
});

function economyRow(overrides: Partial<CompanyEconomyRow> = {}): CompanyEconomyRow {
  return {
    companyId: "a",
    companyName: "Firma",
    itemCode: "iron",
    dailyOutput: 10,
    outputValuePerDay: 10,
    inputCostPerDay: 2,
    netValuePerDay: 8,
    marginPercent: 80,
    rank: 1,
    role: "self-sufficient",
    ...overrides,
  } as CompanyEconomyRow;
}

describe("sortCompanies", () => {
  it("has no location-bonus sort mode", () => {
    expect(Object.keys(COMPANY_SORT_LABELS)).toEqual(["order", "gross", "net", "automation"]);
  });

  it("defaults to problem companies first for the 'order' mode", () => {
    const healthy = company({ id: "healthy" });
    const disabled = company({ id: "disabled", disabledAt: "2026-08-16T00:00:00.000Z" });
    expect(sortCompanies([healthy, disabled], "order", new Map()).map((c) => c.id)).toEqual(["disabled", "healthy"]);
  });

  it("sorts by gross output descending", () => {
    const low = company({ id: "low" });
    const high = company({ id: "high" });
    const economyByCompanyId = new Map([
      ["low", economyRow({ outputValuePerDay: 5 })],
      ["high", economyRow({ outputValuePerDay: 50 })],
    ]);
    expect(sortCompanies([low, high], "gross", economyByCompanyId).map((c) => c.id)).toEqual(["high", "low"]);
  });

  it("sorts by standalone net descending", () => {
    const low = company({ id: "low" });
    const high = company({ id: "high" });
    const economyByCompanyId = new Map([
      ["low", economyRow({ netValuePerDay: 1 })],
      ["high", economyRow({ netValuePerDay: 40 })],
    ]);
    expect(sortCompanies([low, high], "net", economyByCompanyId).map((c) => c.id)).toEqual(["high", "low"]);
  });

  it("sorts weakest automation first", () => {
    const strong = company({ id: "strong", aeLevel: 6 });
    const weak = company({ id: "weak", aeLevel: 2 });
    expect(sortCompanies([strong, weak], "automation", new Map()).map((c) => c.id)).toEqual(["weak", "strong"]);
  });
});

describe("filterCompanies", () => {
  const healthy = company({ id: "healthy", itemCode: "iron" });
  const disabled = company({ id: "disabled", itemCode: "steel", disabledAt: "2026-08-16T00:00:00.000Z" });
  const list = [healthy, disabled];

  it("keeps everything for 'all'", () => {
    expect(filterCompanies(list, "all").map((c) => c.id)).toEqual(["healthy", "disabled"]);
  });

  it("keeps only companies needing attention for 'attention'", () => {
    expect(filterCompanies(list, "attention").map((c) => c.id)).toEqual(["disabled"]);
  });

  it("keeps only disabled companies for 'disabled'", () => {
    expect(filterCompanies(list, "disabled").map((c) => c.id)).toEqual(["disabled"]);
  });

  it("keeps only companies making the given product otherwise", () => {
    expect(filterCompanies(list, "steel").map((c) => c.id)).toEqual(["disabled"]);
  });
});

describe("companyFilterProducts", () => {
  it("lists the distinct products, sorted", () => {
    const list = [company({ itemCode: "steel" }), company({ itemCode: "iron" }), company({ itemCode: "steel" })];
    expect(companyFilterProducts(list)).toEqual(["iron", "steel"]);
  });
});
