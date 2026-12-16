import type { PlayerCompany } from "../../api/warera/types";
import { CORE_REGION_BONUS_PERCENT } from "../employees";

// Location does not change production. In a core region of the owner's own country employees
// work 5% more. Wage tax always goes to whichever country holds the region.
export function companyLocationStatus(company: PlayerCompany): string {
  if (company.isHomeCoreRegion === null) return "nepoznato";
  if (!company.isHomeCoreRegion) return "ne";
  return company.isRegionOccupied ? "da, okupirana" : "da";
}

export function companyLocationNote(company: PlayerCompany): string {
  if (company.isHomeCoreRegion === null) {
    return "Bez državljanstva ne mogu da proverim da li je firma u matičnoj regiji.";
  }
  if (!company.isHomeCoreRegion) {
    return `Firma nije u matičnoj regiji tvoje države, pa zaposleni ovde nemaju +${CORE_REGION_BONUS_PERCENT}%, a porez sa njihove plate ide drugoj državi.${
      company.freeMoves > 0 ? " Imaš besplatnu selidbu za ovu firmu, iskoristi je da je vratiš kući." : ""
    }`;
  }
  return `Matična regija tvoje države: zaposleni ovde rade ${CORE_REGION_BONUS_PERCENT}% više.${
    company.isRegionOccupied ? " Region je trenutno okupiran, pa bitke ovde mogu da koštaju zaposlene sreće." : ""
  }`;
}
