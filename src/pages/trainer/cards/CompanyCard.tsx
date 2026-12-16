import { GLOSSARY } from "../../../lib/glossary";
import { formatGold } from "../formatGold";
import { formatUnits } from "../formatUnits";
import { ECONOMY_HELP } from "../economyHelp";
import { InfoTooltip } from "../../../shared/InfoTooltip";
import { companyLabel, itemImageUrl, itemLabel, toFlagEmoji, useItemImageFallback } from "../../../shared/format";
import { companyChainRoleLabel } from "../../../domain/trainer/companyChainRole";
import { companyLocationNote, companyLocationStatus } from "../../../domain/trainer/companyLocation";
import type { CompanyEconomyRow } from "../../../domain/trainer/recommend";
import type { PlayerCompany } from "../../../api/warera/types";

export function CompanyCard({
  company,
  index,
  economy,
  employeeSlots,
}: {
  company: PlayerCompany;
  index: number;
  economy: CompanyEconomyRow | null;
  employeeSlots: number;
}) {
  const disabled = Boolean(company.disabledAt);
  const region = company.regionName
    ? `${toFlagEmoji(company.regionCountryCode) ? `${toFlagEmoji(company.regionCountryCode)} ` : ""}${company.regionName}`
    : "Nepoznat region";

  return (
    <details className={`company-card${disabled ? " is-disabled" : ""}`}>
      <summary className="collapsible-summary">
        <img className="company-thumb" src={itemImageUrl(company.itemCode)} alt="" aria-hidden="true" loading="lazy" onError={useItemImageFallback} />
        <span className="company-summary-body">
          <span className="company-heading-row">
            <strong>{companyLabel(company.name, index)}</strong>
            <span>{itemLabel(company.itemCode)} · {region}</span>
            <span className="company-chips">
              {disabled ? <span className="company-chip is-bad">isključena</span> : null}
              {company.isStorageFull ? <span className="company-chip is-bad">skladište puno</span> : null}
              {company.isHomeCoreRegion === false ? <span className="company-chip is-warn">van matične regije</span> : null}
              <span className="company-chip">automatizacija {company.aeLevel}</span>
              <span className="company-chip">zaposleni: {employeeSlots === 1 ? "1 mesto" : `${employeeSlots} mesta`}</span>
            </span>
          </span>
          {disabled ? null : economy ? (
            <p className="company-economy-line">
              <span>Pravi <b>{formatUnits(economy.dailyOutput)} kom/dan</b></span>
              <span>Ulaz <b>{formatGold(economy.inputCostPerDay)}</b></span>
              <span>Solo neto <b>{formatGold(economy.netValuePerDay)}</b></span>
              <span className="company-role">{companyChainRoleLabel(economy.role)}</span>
            </p>
          ) : null}
        </span>
        <span className="collapsible-chevron" aria-hidden="true" />
      </summary>
      <div className="company-detail">
        <dl className="company-detail-stats">
          <div>
            <dt>
              Matična regija
              <InfoTooltip label={GLOSSARY.maticnaRegija.label}>{GLOSSARY.maticnaRegija.body}</InfoTooltip>
            </dt>
            <dd>{companyLocationStatus(company)}</dd>
          </div>
          <div>
            <dt>Break room</dt>
            <dd>nivo {company.breakRoomLevel} · {employeeSlots === 1 ? "1 mesto" : `${employeeSlots} mesta`}</dd>
          </div>
          {company.freeMoves > 0 ? (
            <div>
              <dt>Besplatna selidba</dt>
              <dd>{company.freeMoves === 1 ? "imaš jednu" : `imaš ${company.freeMoves}`}</dd>
            </div>
          ) : null}
          {economy ? (
            <>
              <div>
                <dt>Bruto izlaz</dt>
                <dd>{formatGold(economy.outputValuePerDay)}</dd>
              </div>
              <div>
                <dt>
                  Solo neto
                  <InfoTooltip label="Samostalno i lanac">{ECONOMY_HELP.standaloneVsChain}</InfoTooltip>
                </dt>
                <dd>{formatGold(economy.netValuePerDay)}</dd>
              </div>
            </>
          ) : null}
        </dl>
        <p className="trainer-note">{companyLocationNote(company)}</p>
      </div>
    </details>
  );
}
