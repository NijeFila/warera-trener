import { useWorkforceQuery } from "../../../api/warera/queries";
import { getWarEraErrorMessage, isWarEraApiError } from "../../../api/warera/client";
import { summarizeWorkforce } from "../../../domain/workforce";
import { EMPLOYEE_RECRUIT_ENERGY } from "../../../domain/employees";
import { formatGold, formatSmallGold } from "../formatGold";
import { companyLabel } from "../../../shared/format";
import type { PlayerProfile } from "../../../api/warera/types";
import { describeWorkforceIssue } from "./workforceCopy";

const VISIBLE_ISSUES = 5;

function signedGold(value: number) {
  return `${value >= 0 ? "+" : "−"}${formatSmallGold(Math.abs(value))}`;
}

export function WorkforcePanel({ profile, ppMoneyValue }: { profile: PlayerProfile; ppMoneyValue: number | null }) {
  const query = useWorkforceQuery(profile, true);

  if (query.isPending) {
    return <p className="workforce-status" role="status">Učitavam zaposlene…</p>;
  }

  if (query.isError) {
    const rejected = isWarEraApiError(query.error) && (query.error.status === 401 || query.error.status === 403);
    return (
      <div className="workforce-status" role="alert">
        <p>{rejected ? "WarEra nije prihvatio sačuvani ključ. Proveri ga u zaglavlju." : getWarEraErrorMessage(query.error)}</p>
        {rejected ? null : (
          <button type="button" className="secondary-button" onClick={() => void query.refetch()}>
            Probaj ponovo
          </button>
        )}
      </div>
    );
  }

  const rosters = query.data.map((entry) => ({
    ...entry,
    company: { ...entry.company, name: companyLabel(entry.company.name, profile.companies.findIndex((item) => item.id === entry.company.id)) },
  }));
  const summary = summarizeWorkforce(rosters, ppMoneyValue);
  if (summary.employeeCount === 0) {
    return (
      <p className="workforce-status">
        Još nemaš zaposlene. Tri kandidata koštaju {EMPLOYEE_RECRUIT_ENERGY} energije, a zaposlenje je besplatno.
      </p>
    );
  }

  const activeCompanies = summary.companies.filter((company) => !company.isDisabled);
  const disabledCompanies = summary.companies.filter((company) => company.isDisabled);
  const activeEmployees = activeCompanies.reduce((sum, company) => sum + company.employeeCount, 0);
  const idleEmployees = summary.employeeCount - activeEmployees;
  const shownIssues = summary.issues.slice(0, VISIBLE_ISSUES);
  const hiddenIssues = summary.issues.length - shownIssues.length;

  return (
    <div className="workforce">
      <dl className="work-pay-stats">
        <div>
          <dt>Rade</dt>
          <dd>
            {activeEmployees} od {summary.slots} mesta
          </dd>
        </div>
        <div>
          <dt>Proizvode</dt>
          <dd>{Math.round(summary.ppPerDay).toLocaleString("sr-RS")} PP dnevno</dd>
        </div>
        <div>
          <dt>Plate</dt>
          <dd>{formatGold(summary.wagesPerDay)} dnevno</dd>
        </div>
        {summary.netPerDay !== null ? (
          <div>
            <dt>Ostaje ti</dt>
            <dd>{signedGold(summary.netPerDay)} dnevno</dd>
          </div>
        ) : null}
      </dl>

      {shownIssues.length > 0 ? (
        <ul className="improvement-tip-list workforce-issues" aria-label="Šta da središ kod zaposlenih">
          {shownIssues.map((issue) => {
            const copy = describeWorkforceIssue(issue);
            const severity = issue.kind === "openSlots" || issue.kind === "losingMoney" ? "low" : issue.kind === "toolWearing" ? "medium" : "high";
            return (
              <li key={issue.kind} className={`improvement-tip improvement-tip-${severity}`}>
                <strong>{copy.title}</strong>
                <p>{copy.body}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="work-pay-advice work-pay-advice-better">Sa zaposlenima je sve u redu.</p>
      )}
      {hiddenIssues > 0 ? <p className="trainer-note">Još {hiddenIssues} manjih stavki vidiš u igri.</p> : null}

      <table className="workforce-table">
        <caption className="sr-only">Zaposleni po firmama</caption>
        <thead>
          <tr>
            <th scope="col">Firma</th>
            <th scope="col">Rade</th>
            <th scope="col">PP/h</th>
            <th scope="col">Dnevno</th>
          </tr>
        </thead>
        <tbody>
          {activeCompanies.map((company) => (
            <tr key={company.companyId}>
              <th scope="row">{company.companyName}</th>
              <td>{`${company.employeeCount}/${company.slots}`}</td>
              <td>{company.ppPerHour.toLocaleString("sr-RS", { maximumFractionDigits: 1 })}</td>
              <td>{company.netPerDay === null ? "—" : signedGold(company.netPerDay)}</td>
            </tr>
          ))}
          {disabledCompanies.length > 0 ? (
            <tr className="workforce-row-off">
              <th scope="row">Isključene ({disabledCompanies.length})</th>
              <td>{idleEmployees}</td>
              <td>0</td>
              <td>—</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
