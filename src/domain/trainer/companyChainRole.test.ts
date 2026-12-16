import { describe, expect, it } from "vitest";
import { companyChainRole, companyChainRoleLabel } from "./companyChainRole";

const rules = {
  items: {
    concrete: { productionNeeds: { limestone: 10 } },
    limestone: { productionNeeds: {} },
    steel: { productionNeeds: { iron: 10 } },
    iron: { productionNeeds: {} },
  },
};

describe("companyChainRole", () => {
  it("flags a company whose own output is a bottleneck", () => {
    const companies = [{ id: "c1", itemCode: "limestone" }];
    const flow = [{ itemCode: "limestone", status: "bottleneck" as const, usedPerDay: 5 }];
    expect(companyChainRole(companies[0], companies, flow, rules)).toBe("bottleneck");
  });

  it("credits a company that feeds other companies in the chain", () => {
    const companies = [{ id: "c1", itemCode: "limestone" }, { id: "c2", itemCode: "concrete" }];
    const flow = [{ itemCode: "limestone", status: "balanced" as const, usedPerDay: 4 }];
    expect(companyChainRole(companies[0], companies, flow, rules)).toBe("feeds-chain");
  });

  it("falls back to chain-input when a consumer exists but usage rounded to zero", () => {
    const companies = [{ id: "c1", itemCode: "limestone" }, { id: "c2", itemCode: "concrete" }];
    const flow = [{ itemCode: "limestone", status: "surplus" as const, usedPerDay: 0 }];
    expect(companyChainRole(companies[0], companies, flow, rules)).toBe("chain-input");
  });

  it("labels a standalone producer as sell-output when nothing consumes its item", () => {
    const companies = [{ id: "c1", itemCode: "iron" }];
    const flow = [{ itemCode: "iron", status: "surplus" as const, usedPerDay: 0 }];
    expect(companyChainRole(companies[0], companies, flow, rules)).toBe("sell-output");
  });

  it("ignores itself when checking for consumers", () => {
    const companies = [{ id: "c1", itemCode: "iron" }];
    const flow = [{ itemCode: "iron", status: "surplus" as const, usedPerDay: 0 }];
    expect(companyChainRole(companies[0], companies, flow, rules)).toBe("sell-output");
  });
});

describe("companyChainRoleLabel", () => {
  it("labels every role in Serbian", () => {
    expect(companyChainRoleLabel("bottleneck")).toBe("manjak u lancu");
    expect(companyChainRoleLabel("feeds-chain")).toBe("hrani druge firme");
    expect(companyChainRoleLabel("chain-input")).toBe("ulaz za lanac");
    expect(companyChainRoleLabel("sell-output")).toBe("izlaz za prodaju");
  });
});
