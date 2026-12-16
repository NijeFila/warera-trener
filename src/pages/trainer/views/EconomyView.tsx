import { useState } from "react";
import { CollapsibleSection } from "../CollapsibleSection";
import { CompanyCard } from "../cards/CompanyCard";
import { EmployeesCard } from "../cards/EmployeesCard";
import { EnergyWorkCard } from "../cards/EnergyWorkCard";
import { COMPANY_SORT_LABELS, companyFilterProducts, filterCompanies, sortCompanies } from "./companyOrder";
import type { CompanyFilter, CompanySort } from "./companyOrder";
import { formatGold } from "../formatGold";
import { formatSignedBalance, formatUnits } from "../formatUnits";
import { ECONOMY_HELP } from "../economyHelp";
import { InfoTooltip } from "../../../shared/InfoTooltip";
import { itemImageUrl, itemLabel, useItemImageFallback } from "../../../shared/format";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { TrainerMode } from "../../../domain/trainer/views";
import { employeeSlots } from "../../../domain/employees";
import type { GameConfigResponse, ManagerWageStats, PlayerProfile } from "../../../api/warera/types";

function statusText(status: "bottleneck" | "balanced" | "surplus") {
  return status === "bottleneck" ? "fali" : status === "surplus" ? "višak" : "taman";
}

export function EconomyView({
  profile,
  advice,
  rules,
  managerStats,
  ppMoneyValue,
  mode,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  rules: GameConfigResponse | undefined;
  managerStats: ManagerWageStats | undefined;
  ppMoneyValue: number | null;
  mode: TrainerMode;
}) {
  const [companySort, setCompanySort] = useState<CompanySort>("order");
  const [companyFilter, setCompanyFilter] = useState<CompanyFilter>("all");

  const summary = advice.economySummary;
  const bottlenecks = advice.resourceFlow.filter((row) => row.status === "bottleneck");
  const rows = [...advice.resourceFlow].sort((left, right) => left.netPerDay - right.netPerDay);
  const economyById = new Map(advice.companyEconomics.map((row) => [row.companyId, row]));
  const products = companyFilterProducts(profile.companies);
  const visibleCompanies = sortCompanies(filterCompanies(profile.companies, companyFilter), companySort, economyById);
  const energyWork = <EnergyWorkCard profile={profile} advice={advice} rules={rules} managerStats={managerStats} mode={mode} />;

  if (profile.companies.length === 0) {
    return (
      <div className="trainer-stack">
        <section className="trainer-card">
          <h3>Još nemaš firme</h3>
          <p>Kada napraviš prvu firmu, ovde ću ti računati šta praviš, šta trošiš i šta ostaje za prodaju.</p>
        </section>
        {energyWork}
      </div>
    );
  }

  return (
    <div className="trainer-stack">
      <section className="trainer-card" aria-labelledby="economy-figures-title">
        <h3 id="economy-figures-title">Šta ti ekonomija donosi dnevno</h3>
        <div className="economy-figures">
          <p>
            <span>Samostalni rad<InfoTooltip label="Samostalni rad">{ECONOMY_HELP.selfWork}</InfoTooltip></span>
            <strong>{formatGold(summary.selfWorkValuePerDay)}</strong>
            <small>kada potrošiš svu energiju u svojoj firmi</small>
          </p>
          <p>
            <span>Ostaje ti za prodaju<InfoTooltip label="Neto za prodaju">{ECONOMY_HELP.sellableNet}</InfoTooltip></span>
            <strong>{formatGold(summary.sellableValuePerDay)}</strong>
            <small>višak posle interne potrošnje</small>
          </p>
          <p>
            <span>Fali ti dnevno<InfoTooltip label="Manjak ulaza">{ECONOMY_HELP.missingInput}</InfoTooltip></span>
            <strong>{formatGold(summary.marketInputShortfallValuePerDay)}</strong>
            <small>ovoliko moraš da kupiš</small>
          </p>
          <p>
            <span>Bruto izlaz<InfoTooltip label="Bruto izlaz">{ECONOMY_HELP.grossOutput}</InfoTooltip></span>
            <strong>{formatGold(summary.grossProductionValuePerDay)}</strong>
            <small>{summary.topEarnerLabel ? `najviše nosi ${summary.topEarnerLabel}` : "ukupan izlaz svih firmi"}</small>
          </p>
          <p>
            <span>Pokriven ulaz<InfoTooltip label="Pokriven ulaz">{ECONOMY_HELP.coveredInput}</InfoTooltip></span>
            <strong>{formatGold(summary.internalUseValuePerDay)}</strong>
            <small>ulaz koji tvoje firme same pokrivaju jedna drugoj</small>
          </p>
        </div>
      </section>

      {energyWork}

      <section className="trainer-card" aria-labelledby="bottleneck-title">
        <h3 id="bottleneck-title">Šta koči lanac</h3>
        {bottlenecks.length === 0
          ? <p>Ništa ti trenutno ne fali. Sve što firme troše i sam praviš.</p>
          : (
            <ul className="bottleneck-list">
              {bottlenecks.map((row) => (
                <li key={row.itemCode}>
                  <strong>{row.label}</strong>
                  <span>{formatSignedBalance(row.netPerDay)} dnevno</span>
                  <small>{row.sufficiencyPercent !== null ? `sam praviš ${Math.round(row.sufficiencyPercent)}% potrebnog` : "ne praviš ga uopšte"}</small>
                </li>
              ))}
            </ul>
          )}
        <CollapsibleSection sectionId="resource-table" title={<>Svi resursi <span className="collapsible-count">· {rows.length} redova</span></>}>
          <table className="resource-table" aria-label="Proizvodnja i potrošnja po resursu">
            <thead>
              <tr>
                <th scope="col">Resurs</th>
                <th scope="col">Stanje</th>
                <th scope="col">Praviš<InfoTooltip label="Praviš">{ECONOMY_HELP.produced}</InfoTooltip></th>
                <th scope="col">Trošiš<InfoTooltip label="Trošiš">{ECONOMY_HELP.used}</InfoTooltip></th>
                <th scope="col">Saldo<InfoTooltip label="Saldo">{ECONOMY_HELP.balance}</InfoTooltip></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.itemCode}>
                  <td data-label="Resurs">
                    <img src={itemImageUrl(row.itemCode)} alt="" aria-hidden="true" loading="lazy" onError={useItemImageFallback} />
                    {row.label}
                  </td>
                  <td data-label="Stanje">{statusText(row.status)}</td>
                  <td data-label="Praviš">+{formatUnits(row.producedPerDay)}</td>
                  <td data-label="Trošiš">−{formatUnits(row.usedPerDay)}</td>
                  <td data-label="Saldo">{formatSignedBalance(row.netPerDay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CollapsibleSection>
      </section>

      <CollapsibleSection
        sectionId="company-ranking"
        className="trainer-card"
        title={<><strong>Rang firmi po učinku</strong> <span className="collapsible-count">· {advice.companyEconomics.length}</span></>}
      >
        <table className="ranking-table" aria-label="Firme rangirane po dnevnom bruto izlazu">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Firma</th>
              <th scope="col">Bruto izlaz<InfoTooltip label="Bruto izlaz">{ECONOMY_HELP.grossOutput}</InfoTooltip></th>
              <th scope="col">Ulaz<InfoTooltip label="Ulaz sa tržišta">{ECONOMY_HELP.marketInput}</InfoTooltip></th>
              <th scope="col">Solo neto<InfoTooltip label="Samostalni neto">{ECONOMY_HELP.standaloneNet}</InfoTooltip></th>
            </tr>
          </thead>
          <tbody>
            {[...advice.companyEconomics].sort((left, right) => left.rank - right.rank).map((row) => (
              <tr key={row.companyId}>
                <td data-label="Mesto">{row.rank}</td>
                <td data-label="Firma">{row.companyName}</td>
                <td data-label="Bruto izlaz">{formatGold(row.outputValuePerDay)}</td>
                <td data-label="Ulaz">{formatGold(row.inputCostPerDay)}</td>
                <td data-label="Solo neto">{formatGold(row.netValuePerDay)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CollapsibleSection>

      <section className="trainer-card" aria-labelledby="companies-title">
        <h3 id="companies-title">{advice.companyGoalText}</h3>
        <div className="company-controls">
          <label>
            Sortiraj
            <select value={companySort} onChange={(event) => setCompanySort(event.target.value as CompanySort)}>
              {(Object.entries(COMPANY_SORT_LABELS) as Array<[CompanySort, string]>).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Filtriraj
            <select value={companyFilter} onChange={(event) => setCompanyFilter(event.target.value)}>
              <option value="all">Sve</option>
              <option value="attention">Treba pažnju</option>
              <option value="disabled">Isključene</option>
              {products.map((itemCode) => (
                <option key={itemCode} value={itemCode}>{itemLabel(itemCode)}</option>
              ))}
            </select>
          </label>
        </div>
        {profile.companies.some((company) => Boolean(company.disabledAt)) ? (
          <p className="trainer-note">
            Isključene firme ne ulaze u obračun dok ih ne aktiviraš kroz skill za broj kompanija.
          </p>
        ) : null}
        <div className="company-list">
          {visibleCompanies.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              index={profile.companies.indexOf(company)}
              economy={economyById.get(company.id) ?? null}
              employeeSlots={rules ? employeeSlots(company.breakRoomLevel, rules) : company.breakRoomLevel}
            />
          ))}
          {visibleCompanies.length === 0 ? <p>Nijedna firma ne ispunjava izabrani filter.</p> : null}
        </div>
      </section>

      {rules ? <EmployeesCard profile={profile} rules={rules} ppMoneyValue={ppMoneyValue} /> : null}
    </div>
  );
}
