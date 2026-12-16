import type { PlayerCompany, RawCompanyRoster, RawEmployee } from "../api/warera/types";

export const QUIT_HAPPINESS = 30;
export const RETIREMENT_WARNING_DAYS = 3;
export const TOOL_WEAR_WARNING_SHARE = 0.1;

export type WorkforceIssueKind =
  | "brokenTool"
  | "quitRisk"
  | "retiring"
  | "idle"
  | "toolWearing"
  | "losingMoney"
  | "openSlots";

const ISSUE_ORDER: WorkforceIssueKind[] = ["brokenTool", "quitRisk", "retiring", "idle", "toolWearing", "losingMoney", "openSlots"];

export interface WorkforceIssue {
  kind: WorkforceIssueKind;
  companies: string[];
  employees: string[];
  count: number;
}

export interface CompanyWorkforce {
  companyId: string;
  companyName: string;
  isDisabled: boolean;
  employeeCount: number;
  slots: number;
  ppPerHour: number;
  netPerDay: number | null;
  issueKinds: WorkforceIssueKind[];
}

export interface WorkforceSummary {
  employeeCount: number;
  slots: number;
  ppPerDay: number;
  wagesPerDay: number;
  netPerDay: number | null;
  companies: CompanyWorkforce[];
  issues: WorkforceIssue[];
}

export interface CompanyRoster {
  company: PlayerCompany;
  roster: RawCompanyRoster;
}

function employeeName(employee: RawEmployee) {
  return employee.name?.trim() || "Zaposleni";
}

function employeeIssues(employee: RawEmployee, ppMoneyValue: number | null): WorkforceIssueKind[] {
  const issues: WorkforceIssueKind[] = [];
  const happiness = employee.happinessBreakdown;
  const toolShare =
    employee.toolItem?.state !== undefined && employee.toolItem.maxState ? employee.toolItem.state / employee.toolItem.maxState : null;

  if (employee.toolStatus?.isBroken) issues.push("brokenTool");
  if ((happiness?.quitChance ?? 0) > 0 || (happiness?.value ?? 50) < QUIT_HAPPINESS) issues.push("quitRisk");
  if (employee.retireInDays !== undefined && employee.retireInDays <= RETIREMENT_WARNING_DAYS) issues.push("retiring");
  if (!employee.toolStatus?.isBroken && toolShare !== null && toolShare <= TOOL_WEAR_WARNING_SHARE) issues.push("toolWearing");
  if (ppMoneyValue !== null && (employee.estimate?.production ?? 0) * ppMoneyValue < (employee.wage ?? 0)) issues.push("losingMoney");
  return issues;
}

export function summarizeWorkforce(rosters: CompanyRoster[], ppMoneyValue: number | null): WorkforceSummary {
  const grouped = new Map<WorkforceIssueKind, WorkforceIssue>();
  const addIssue = (kind: WorkforceIssueKind, companyName: string, name: string) => {
    const issue = grouped.get(kind) ?? { kind, companies: [], employees: [], count: 0 };
    if (!issue.companies.includes(companyName)) issue.companies.push(companyName);
    issue.employees.push(name);
    issue.count += 1;
    grouped.set(kind, issue);
  };

  let ppPerHour = 0;
  let wagesPerHour = 0;
  let managerCostPerHour = 0;
  let employeeCount = 0;
  let slots = 0;
  let openSlots = 0;

  const companies = rosters.map(({ company, roster }): CompanyWorkforce => {
    const employees = roster.employees ?? [];
    const isDisabled = Boolean(company.disabledAt) || employees.some((employee) => employee.companyDisabled);
    const cap = roster.hourly?.cap ?? company.breakRoomLevel;
    const issueKinds = new Set<WorkforceIssueKind>();
    employeeCount += employees.length;

    if (isDisabled) {
      for (const employee of employees) addIssue("idle", company.name, employeeName(employee));
      if (employees.length > 0) issueKinds.add("idle");
      return { companyId: company.id, companyName: company.name, isDisabled, employeeCount: employees.length, slots: cap, ppPerHour: 0, netPerDay: 0, issueKinds: [...issueKinds] };
    }

    const companyPp = employees.reduce((sum, employee) => sum + (employee.estimate?.production ?? 0), 0);
    const companyWages = roster.hourly?.wageCost ?? employees.reduce((sum, employee) => sum + (employee.wage ?? 0), 0);
    const companyManager = roster.hourly?.managerCost ?? 0;
    ppPerHour += companyPp;
    wagesPerHour += companyWages;
    managerCostPerHour += companyManager;
    slots += cap;
    openSlots += Math.max(0, cap - employees.length);

    for (const employee of employees) {
      for (const kind of employeeIssues(employee, ppMoneyValue)) {
        addIssue(kind, company.name, employeeName(employee));
        issueKinds.add(kind);
      }
    }

    return {
      companyId: company.id,
      companyName: company.name,
      isDisabled,
      employeeCount: employees.length,
      slots: cap,
      ppPerHour: companyPp,
      netPerDay: ppMoneyValue === null ? null : (companyPp * ppMoneyValue - companyWages - companyManager) * 24,
      issueKinds: [...issueKinds],
    };
  });

  const issues = [...grouped.values()];
  if (openSlots > 0) issues.push({ kind: "openSlots", companies: [], employees: [], count: openSlots });
  issues.sort((left, right) => ISSUE_ORDER.indexOf(left.kind) - ISSUE_ORDER.indexOf(right.kind));

  return {
    employeeCount,
    slots,
    ppPerDay: ppPerHour * 24,
    wagesPerDay: wagesPerHour * 24,
    netPerDay: ppMoneyValue === null ? null : (ppPerHour * ppMoneyValue - wagesPerHour - managerCostPerHour) * 24,
    companies,
    issues,
  };
}
