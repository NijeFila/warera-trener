import { wareraGet } from "./client";
import type { PlayerCompany, RawCompanyRoster } from "./types";
import type { CompanyRoster } from "../../domain/workforce";

/** Rosters are readable with any WarEra API key, for any company. */
export async function fetchCompanyRosters(companies: PlayerCompany[], signal?: AbortSignal): Promise<CompanyRoster[]> {
  return Promise.all(
    companies.map(async (company) => ({
      company,
      roster: await wareraGet<RawCompanyRoster>("employee.getCompanyRoster", { companyId: company.id }, { signal }),
    })),
  );
}
