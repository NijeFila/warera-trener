import { CollapsibleSection } from "../CollapsibleSection";
import {
  CORE_REGION_BONUS_PERCENT,
  EMPLOYEE_EVENT_DEFAULT_HOURS,
  EMPLOYEE_MAX_SPECIALIZATION_PERCENT,
  EMPLOYEE_QUIT_HAPPINESS,
  EMPLOYEE_RECRUIT_ENERGY,
  EMPLOYEE_TRAIN_ENERGY,
  RESPONSIBILITY_HAPPINESS_PER_POINT,
  employeeBaseDay,
  employeeOutlook,
} from "../../../domain/employees";
import { useHasWarEraApiKey } from "../../../lib/useWarEraApiKey";
import { ConnectAccountGuide } from "../../../shared/ConnectAccountGuide";
import { companyLabel, companyNoun } from "../../../shared/format";
import { formatSmallGold } from "../formatGold";
import { WorkforcePanel } from "./WorkforcePanel";
import type { GameConfigResponse, PlayerProfile } from "../../../api/warera/types";

function decimal(value: number) {
  return value.toLocaleString("sr-RS", { maximumFractionDigits: 2 });
}

export function EmployeesCard({
  profile,
  rules,
  ppMoneyValue,
}: {
  profile: PlayerProfile;
  rules: GameConfigResponse;
  ppMoneyValue: number | null;
}) {
  const hasKey = useHasWarEraApiKey();
  const outlook = employeeOutlook(profile, rules);
  const example = ppMoneyValue ? employeeBaseDay(3, ppMoneyValue) : null;
  const abroadNames = outlook.companiesAbroad.map((company) => `"${companyLabel(company.name, profile.companies.indexOf(company))}"`);
  const rulesList = [
    `Tri kandidata koštaju ${EMPLOYEE_RECRUIT_ENERGY} energije, nova trojka još ${EMPLOYEE_RECRUIT_ENERGY}. Zaposlenje je besplatno, a trening košta ${EMPLOYEE_TRAIN_ENERGY} energije.`,
    example
      ? `Radnik sa proizvodnjom 3 napravi ${Math.round(example.ppPerDay)} PP dnevno i traži oko ${formatSmallGold(example.wagePerDay)}: plata pokrije osnovni rad, a zaradu donose bonusi.`
      : "Plata je otprilike ono što radnik napravi bez bonusa, pa zaradu donose bonusi.",
    `Bonusi su menadžment, sreća iznad 50, alat, do +${EMPLOYEE_MAX_SPECIALIZATION_PERCENT}% za dane na istom proizvodu i +${CORE_REGION_BONUS_PERCENT}% u matičnoj regiji. Alat radi u svakoj firmi.`,
    `Sreća počinje na 50, a svaki poen odgovornosti dodaje ${RESPONSIBILITY_HAPPINESS_PER_POINT}. Ispod ${EMPLOYEE_QUIT_HAPPINESS} radnik može da ode; pun magacin i neplaćena plata je obaraju.`,
    "Premeštanje između tvojih firmi je besplatno, a otpuštanje više ne kvari sreću ostalima.",
    `Događaje zaposlenih reši za ${EMPLOYEE_EVENT_DEFAULT_HOURS} sati, inače igra bira podrazumevani odgovor.`,
  ];

  return (
    <section className="trainer-card" aria-labelledby="employees-title">
      <h3 id="employees-title">Zaposleni</h3>

      {hasKey ? (
        <WorkforcePanel profile={profile} ppMoneyValue={ppMoneyValue} />
      ) : (
        <div className="workforce-connect">
          <p className="work-pay-advice">
            Poveži WarEra nalog i ovde ćeš videti zaposlene po firmama: ko stoji, ko može da ode, kome treba alat i koliko ti
            ostaje posle plata.
          </p>
          <ConnectAccountGuide />
        </div>
      )}

      <h4 className="energy-work-subtitle">Šta važi za sve tvoje firme</h4>
      <dl className="work-pay-stats">
        <div>
          <dt>Mesta za zaposlene</dt>
          <dd>{outlook.totalSlots}</dd>
        </div>
        {outlook.taxes.map((tax) => (
          <div key={tax.countryName ?? "nepoznata"}>
            <dt>
              Porez na platu{outlook.taxes.length > 1 || tax.countryName ? ` · ${tax.countryName ?? "nepoznata država"}` : ""}
              {outlook.taxes.length > 1 ? ` (${tax.companyCount} ${companyNoun(tax.companyCount)})` : ""}
            </dt>
            <dd>
              {decimal(tax.incomeTaxPercent)}% · −{decimal(tax.happinessCost)} sreće
            </dd>
          </div>
        ))}
        <div>
          <dt>Tvoj menadžment</dt>
          <dd>+{outlook.managementBonusPercent}% proizvodnje</dd>
        </div>
        <div>
          <dt>Van matične regije</dt>
          <dd>
            {outlook.companiesWithUnknownHome > 0 && outlook.companiesAbroad.length === 0
              ? "nepoznato"
              : `${outlook.companiesAbroad.length} ${companyNoun(outlook.companiesAbroad.length)}`}
          </dd>
        </div>
      </dl>

      {outlook.companiesAbroad.length > 0 ? (
        <p className="work-pay-advice work-pay-advice-better">
          Vrati {abroadNames.join(", ")} u matičnu regiju svoje države: zaposleni tamo rade {CORE_REGION_BONUS_PERCENT}% više
          {outlook.abroadWithFreeMove > 0
            ? `, a ${outlook.abroadWithFreeMove === outlook.companiesAbroad.length ? "selidba je besplatna" : `${outlook.abroadWithFreeMove} od njih može da se seli besplatno`}`
            : ""}
          .
        </p>
      ) : null}
      {outlook.nextBreakRoom ? (
        <p className="work-pay-advice">
          Sledeće mesto: break room nivo {outlook.nextBreakRoom.toLevel} u firmi "{outlook.nextBreakRoom.companyName}", {outlook.nextBreakRoom.steelCost} čelika.
        </p>
      ) : (
        <p className="work-pay-advice">Break room 2 se isplati tek od automatizacije 4, a break room 3 od automatizacije 6.</p>
      )}

      <CollapsibleSection sectionId="employee-rules" title={<>Pravila za zaposlene <span className="collapsible-count">· {rulesList.length}</span></>}>
        <ul className="warning-list">
          {rulesList.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </CollapsibleSection>
    </section>
  );
}
