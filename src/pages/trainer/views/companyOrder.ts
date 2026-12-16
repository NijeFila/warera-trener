import type { CompanyEconomyRow } from "../../../domain/trainer/recommend";
import type { PlayerCompany } from "../../../api/warera/types";

/**
 * A company needs attention when it is disabled, its storage is full, or it stands outside a core
 * region of the player's country (its employees miss the 5% home bonus). An unknown home status
 * is not a problem the player can act on.
 */
export function needsAttention(company: PlayerCompany): boolean {
  return Boolean(company.disabledAt) || company.isStorageFull || company.isHomeCoreRegion === false;
}

// "order" is the default: companies that need attention come first.
export type CompanySort = "order" | "gross" | "net" | "automation";

export const COMPANY_SORT_LABELS: Record<CompanySort, string> = {
  order: "Podrazumevano (problemi prvo)",
  gross: "Bruto izlaz",
  net: "Samostalni neto",
  automation: "Najslabija automatizacija",
};

export function orderCompanies(companies: PlayerCompany[]): PlayerCompany[] {
  return [...companies].sort((left, right) => Number(needsAttention(right)) - Number(needsAttention(left)));
}

export function sortCompanies(
  companies: PlayerCompany[],
  sort: CompanySort,
  economyByCompanyId: Map<string, CompanyEconomyRow>,
): PlayerCompany[] {
  if (sort === "order") return orderCompanies(companies);

  const sorted = [...companies];
  if (sort === "gross") {
    sorted.sort((left, right) => (economyByCompanyId.get(right.id)?.outputValuePerDay ?? -1) - (economyByCompanyId.get(left.id)?.outputValuePerDay ?? -1));
  } else if (sort === "net") {
    sorted.sort((left, right) => (economyByCompanyId.get(right.id)?.netValuePerDay ?? -1) - (economyByCompanyId.get(left.id)?.netValuePerDay ?? -1));
  } else if (sort === "automation") {
    sorted.sort((left, right) => left.aeLevel - right.aeLevel);
  }
  return sorted;
}

// "all", "attention" and "disabled" are fixed choices; any other value is an item code.
export type CompanyFilter = "all" | "attention" | "disabled" | string;

export function filterCompanies(companies: PlayerCompany[], filter: CompanyFilter): PlayerCompany[] {
  if (filter === "all") return companies;
  if (filter === "attention") return companies.filter(needsAttention);
  if (filter === "disabled") return companies.filter((company) => Boolean(company.disabledAt));
  return companies.filter((company) => company.itemCode === filter);
}

export function companyFilterProducts(companies: PlayerCompany[]): string[] {
  return [...new Set(companies.map((company) => company.itemCode))].sort();
}
