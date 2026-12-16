import { describe, expect, it } from "vitest";
import type { PlayerCompany } from "../../api/warera/types";
import { companyLocationNote, companyLocationStatus } from "./companyLocation";

const company = (overrides: Partial<PlayerCompany>) =>
  ({ isHomeCoreRegion: true, isRegionOccupied: false, freeMoves: 0, ...overrides }) as PlayerCompany;

describe("company location", () => {
  it("credits a home company with the employee bonus", () => {
    expect(companyLocationStatus(company({}))).toBe("da");
    expect(companyLocationNote(company({}))).toContain("5%");
  });

  it("warns about occupation without calling the region foreign", () => {
    const occupied = company({ isRegionOccupied: true });
    expect(companyLocationStatus(occupied)).toBe("da, okupirana");
    expect(companyLocationNote(occupied)).toContain("okupiran");
  });

  it("sends a company abroad home, mentioning the free move when it has one", () => {
    expect(companyLocationStatus(company({ isHomeCoreRegion: false }))).toBe("ne");
    expect(companyLocationNote(company({ isHomeCoreRegion: false, freeMoves: 1 }))).toContain("besplatnu selidbu");
    expect(companyLocationNote(company({ isHomeCoreRegion: false, freeMoves: 0 }))).not.toContain("besplatnu");
  });

  it("admits it cannot tell without citizenship", () => {
    expect(companyLocationStatus(company({ isHomeCoreRegion: null }))).toBe("nepoznato");
    expect(companyLocationNote(company({ isHomeCoreRegion: null }))).toContain("državljanstv");
  });
});
