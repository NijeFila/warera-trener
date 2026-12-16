import { useState } from "react";
import { GLOSSARY } from "../../../lib/glossary";
import { InfoTooltip } from "../../../shared/InfoTooltip";
import { estimateManagerPay, MAX_MANAGEMENT_VALUE } from "../../../domain/managerPay";
import { EMPLOYEE_RECRUIT_ENERGY } from "../../../domain/employees";
import { formatGold, formatSmallGold } from "../formatGold";
import { formatUnits } from "../formatUnits";
import { formatHours } from "../formatHours";
import { addProfileReminder, formatReminderDateTime } from "../reminders";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { TrainerMode } from "../../../domain/trainer/views";
import type { GameConfigResponse, ManagerWageStats, PlayerProfile } from "../../../api/warera/types";

export function EnergyWorkCard({
  profile,
  advice,
  rules,
  managerStats,
  mode,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  rules: GameConfigResponse | undefined;
  managerStats: ManagerWageStats | undefined;
  mode: TrainerMode;
}) {
  const [reminderStatus, setReminderStatus] = useState("");
  const selfWork = advice.selfWork;
  const managerUnlock = advice.unlocks.managerJob;
  const maxManagement = rules?.skills.management?.levels["10"]?.value ?? MAX_MANAGEMENT_VALUE;
  const managerPay = estimateManagerPay(profile.managementValue, managerStats, profile.managerTaxPercent, maxManagement);
  const energy = profile.workCapacity;
  const strategic = [
    profile.strategicBonus.production > 0 ? `+${profile.strategicBonus.production} PP po radu` : null,
    profile.strategicBonus.energy > 0 ? `+${profile.strategicBonus.energy} energije` : null,
    profile.strategicBonus.management > 0 ? `+${profile.strategicBonus.management} menadžmenta` : null,
  ].filter((item): item is string => item !== null);

  function remindWhenFull() {
    if (!selfWork) return;
    addProfileReminder(window.localStorage, profile.userId, {
      id: "energy-full",
      label: "Energija ti je puna. Potroši je na samostalni rad pre nego što obnova propadne.",
      dueAt: new Date(Date.now() + selfWork.hoursUntilFull * 60 * 60 * 1_000).toISOString(),
    });
    setReminderStatus("Podsetnik je sačuvan. Otvori „Moje stvari” da ga vidiš ili obrišeš.");
  }

  return (
    <section className="trainer-card" aria-labelledby="energy-work-title">
      <h3 id="energy-work-title">Energija i rad</h3>

      {selfWork ? (
        <>
          <p className="work-pay-figure">
            <strong>{selfWork.valuePerDay !== null ? formatGold(selfWork.valuePerDay) : `${Math.round(selfWork.ppPerDay).toLocaleString("sr-RS")} PP`}</strong>
            <span>
              dnevno od samostalnog rada
              {selfWork.valuePerDay !== null ? ` · ${Math.round(selfWork.ppPerDay).toLocaleString("sr-RS")} PP` : ""}, kada potrošiš svu energiju
            </span>
          </p>
          <dl className="work-pay-stats">
            <div>
              <dt>
                Po jednom radu
                <InfoTooltip label={GLOSSARY.pp.label}>{GLOSSARY.pp.body}</InfoTooltip>
              </dt>
              <dd>
                {formatUnits(selfWork.ppPerAction)} PP{selfWork.valuePerAction !== null ? ` · ${formatSmallGold(selfWork.valuePerAction)}` : ""}
              </dd>
            </div>
            <div>
              <dt>Radova dnevno</dt>
              <dd>{selfWork.actionsPerDay.toLocaleString("sr-RS", { maximumFractionDigits: 1 })}</dd>
            </div>
            <div>
              <dt>Energija sada</dt>
              <dd>
                {formatUnits(Math.min(energy.energyCurrent, energy.energyMax))}/{formatUnits(energy.energyMax)} · {selfWork.actionsNow}× odmah
              </dd>
            </div>
            <div>
              <dt>Puna za</dt>
              <dd>{formatHours(selfWork.hoursUntilFull)}</dd>
            </div>
          </dl>
          {selfWork.energyShare >= 1 ? (
            <p className="work-pay-advice work-pay-advice-better">Energija je puna. Obnova propada dok je ne potrošiš.</p>
          ) : null}
          {strategic.length > 0 ? (
            <p className="work-pay-advice">
              Strateški resursi tvoje države ili alijanse ti daju {strategic.join(", ")}. Već su uračunati.
            </p>
          ) : null}
          <p className="work-pay-advice">
            Tri kandidata za posao i trening zaposlenog troše po {EMPLOYEE_RECRUIT_ENERGY} energije, koliko i jedan samostalni rad.
          </p>
          {mode === "owner" && selfWork.hoursUntilFull >= 0.25 ? (
            <p className="trainer-note">
              <button type="button" className="secondary-button" onClick={remindWhenFull}>
                Podseti me kad se energija napuni · {formatReminderDateTime(new Date(Date.now() + selfWork.hoursUntilFull * 3_600_000).toISOString())}
              </button>
              {reminderStatus ? <span role="status">{reminderStatus}</span> : null}
            </p>
          ) : null}
        </>
      ) : (
        <p>Za ovaj nalog nemam podatke o energiji i proizvodnji.</p>
      )}

      <h4 className="energy-work-subtitle">Posao menadžera</h4>
      {profile.level < managerUnlock ? (
        <p className="work-pay-advice">
          Otključava se na nivou {managerUnlock}. Menadžer vodi tuđu firmu za platu po poenu menadžmenta, a posao ne troši energiju.
        </p>
      ) : managerPay ? (
        <>
          <p className="work-pay-figure">
            <strong>{formatGold(managerPay.dailyAverage)}</strong>
            <span>dnevno kao menadžer, sa tvojih {managerPay.managementValue} poena menadžmenta</span>
          </p>
          <dl className="work-pay-stats">
            <div>
              <dt>Po satu</dt>
              <dd>
                {formatSmallGold(managerPay.hourlyLow)} – {formatSmallGold(managerPay.hourlyHigh)}
              </dd>
            </div>
            {profile.managerTaxPercent !== null ? (
              <div>
                <dt>Porez na platu menadžera</dt>
                <dd>{profile.managerTaxPercent}%</dd>
              </div>
            ) : null}
          </dl>
          <p className="work-pay-advice">
            Ne troši energiju, pa ide uz samostalni rad, a ne umesto njega
            {selfWork?.valuePerDay ? `: samostalni rad ti donosi ${formatGold(selfWork.valuePerDay)} dnevno` : ""}. Poeni u menadžment se zbog plate ne isplate,
            jer svaki poen u energiju ili proizvodnju donosi više.
          </p>
        </>
      ) : (
        <p className="work-pay-advice">Trenutno ne mogu da procenim platu menadžera. Ponude vidiš u igri, u delu za poslove.</p>
      )}
    </section>
  );
}
