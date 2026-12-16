// Takes only the fields it reads, so this module does not depend on recommend.ts's types.
export type CompanyChainRole = "bottleneck" | "feeds-chain" | "chain-input" | "sell-output";

type ChainFlowRow = { itemCode: string; status: "bottleneck" | "balanced" | "surplus"; usedPerDay: number };
type ChainCompany = { id: string; itemCode: string };
type ChainRules = { items: Record<string, { productionNeeds?: Record<string, number> } | undefined> };

export function companyChainRole(
  company: ChainCompany,
  companies: ChainCompany[],
  resourceFlow: ChainFlowRow[],
  rules: ChainRules,
): CompanyChainRole {
  const ownFlow = resourceFlow.find((row) => row.itemCode === company.itemCode);

  if (ownFlow?.status === "bottleneck") return "bottleneck";
  if (ownFlow && ownFlow.usedPerDay > 0) return "feeds-chain";

  const hasConsumer = companies.some(
    (other) => other.id !== company.id && (rules.items[other.itemCode]?.productionNeeds?.[company.itemCode] ?? 0) > 0,
  );
  return hasConsumer ? "chain-input" : "sell-output";
}

export function companyChainRoleLabel(role: CompanyChainRole): string {
  switch (role) {
    case "bottleneck":
      return "manjak u lancu";
    case "feeds-chain":
      return "hrani druge firme";
    case "chain-input":
      return "ulaz za lanac";
    case "sell-output":
      return "izlaz za prodaju";
  }
}
