import { EMPLOYEE_RECRUIT_ENERGY } from "../../../domain/employees";
import { QUIT_HAPPINESS, RETIREMENT_WARNING_DAYS } from "../../../domain/workforce";
import type { WorkforceIssue } from "../../../domain/workforce";

export function listNames(names: string[], max = 3) {
  if (names.length <= max) return names.join(", ");
  return `${names.slice(0, max).join(", ")} i još ${names.length - max}`;
}

function where(issue: WorkforceIssue) {
  return issue.companies.length === 1 ? ` u firmi „${issue.companies[0]}”` : "";
}

export function describeWorkforceIssue(issue: WorkforceIssue): { title: string; body: string } {
  const names = listNames(issue.employees);
  switch (issue.kind) {
    case "brokenTool":
      return { title: "Pukao alat", body: `${names}${where(issue)}. Bez alata nema ni njegovog bonusa, daj im novi.` };
    case "quitRisk":
      return { title: "Mogu da daju otkaz", body: `${names}${where(issue)}. Sreća im je ispod ${QUIT_HAPPINESS}; podigni je pre nego što odu.` };
    case "retiring":
      return {
        title: `Odlaze u penziju za ${RETIREMENT_WARNING_DAYS} dana ili manje`,
        body: `${names}${where(issue)}. Na vreme regrutuj zamenu.`,
      };
    case "idle":
      return {
        title: `${issue.count} u isključenim firmama`,
        body: `${listNames(issue.companies)}. Tamo ne rade, ne treniraju i ne stare. Premesti ih u aktivnu firmu ili vrati firmu u rad.`,
      };
    case "toolWearing":
      return { title: "Alat je skoro istrošen", body: `${names}${where(issue)}. Spremi novi pre nego što pukne.` };
    case "losingMoney":
      return { title: "Plata veća od učinka", body: `${names}${where(issue)}. Treniraj ih ili ih zameni boljim kandidatom.` };
    case "openSlots":
      return {
        title: issue.count === 1 ? "Jedno slobodno mesto" : `${issue.count} slobodnih mesta`,
        body: `Tri kandidata koštaju ${EMPLOYEE_RECRUIT_ENERGY} energije, a zaposlenje je besplatno.`,
      };
  }
}
