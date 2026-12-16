import { CollapsibleSection } from "../CollapsibleSection";
import { EnergyNudge } from "../cards/EnergyNudge";
import { NewcomerNudge } from "../cards/NewcomerNudge";
import { WorkforceNudge } from "../cards/WorkforceNudge";
import { GuideNudge } from "../cards/GuideNudge";
import { NextMoveCard } from "../cards/NextMoveCard";
import { NextMoveReminder } from "../cards/NextMoveReminder";
import { OtherSkills } from "../cards/OtherSkills";
import { SinceLastVisit } from "../cards/SinceLastVisit";
import { SkillFocusCard } from "../cards/SkillFocusCard";
import { TodayChecklist } from "../cards/TodayChecklist";
import { investmentScenarios } from "../cards/investmentScenarios";
import { needsRecovery, recoveryMessage } from "../cards/recoveryStatus";
import { formatGold } from "../formatGold";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { TrainerMode } from "../../../domain/trainer/views";
import type { ProgressSnapshot } from "../../../domain/trainer/workspace";
import type { GameConfigResponse, PlayerProfile } from "../../../api/warera/types";

function pathStatusLabel(status: "done" | "current" | "upcoming") {
  return status === "done" ? "gotovo" : status === "current" ? "sada" : "sledi";
}

export function NowView({
  profile,
  advice,
  rules,
  mode,
  onPin,
  onUnpin,
  onOpenEconomy,
  snapshots,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  rules: GameConfigResponse | undefined;
  mode: TrainerMode;
  onPin: () => void;
  onUnpin: () => void;
  onOpenEconomy: () => void;
  snapshots: ProgressSnapshot[];
}) {
  const tips = advice.improvementTips.slice(0, 3);
  const isOwner = mode === "owner";
  const scenarios = investmentScenarios(advice);
  const recoveryText = needsRecovery(profile, advice) ? recoveryMessage(advice) : null;

  return (
    <div className="trainer-stack">
      <NextMoveCard profile={profile} advice={advice} />
      <EnergyNudge advice={advice} />
      <WorkforceNudge profile={profile} onOpenEconomy={onOpenEconomy} />
      <NewcomerNudge profile={profile} />
      <GuideNudge />
      {isOwner ? <NextMoveReminder profile={profile} advice={advice} /> : null}

      {mode === "scouting" ? (
        <p className="trainer-pin-offer">
          Gledaš tuđ nalog. Ako je ovo tvoj, mogu da pamtim napredak.
          <button type="button" className="secondary-button" onClick={onPin}>Ovo je moj nalog</button>
        </p>
      ) : null}

      {recoveryText ? (
        <div className="trainer-warning" role="status">
          <strong>Vrati nalog na pravi put</strong>
          <p>{recoveryText}</p>
        </div>
      ) : null}

      {isOwner ? <SinceLastVisit profile={profile} snapshots={snapshots} /> : null}
      {isOwner ? <TodayChecklist userId={profile.userId} steps={advice.earlyChecklist} /> : null}

      {tips.length ? (
        <section className="trainer-card" aria-labelledby="fix-list-title">
          <h3 id="fix-list-title">Ovo prvo popravi</h3>
          <ul className="improvement-tip-list">
            {tips.map((tip) => (
              <li key={tip.title} className={`improvement-tip improvement-tip-${tip.severity}`}>
                <span className="tip-severity">{tip.severity === "high" ? "hitno" : tip.severity === "medium" ? "bitno" : "usput"}</span>
                <strong>{tip.title}</strong>
                <p>{tip.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <SkillFocusCard advice={advice} profile={profile} rules={rules} />
      <OtherSkills profile={profile} advice={advice} rules={rules} />

      <section className="trainer-card" aria-labelledby="milestones-title">
        <h3 id="milestones-title">Gde si u planu</h3>
        <ol className="milestone-strip">
          {advice.companyMilestones.map((milestone) => (
            <li key={milestone.label} className={`milestone-${milestone.status}`}>
              <span className="milestone-state">
                {pathStatusLabel(milestone.status)}
              </span>
              <span>{milestone.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {scenarios.length > 0 ? (
        <CollapsibleSection
          sectionId="alternative-moves"
          className="trainer-card"
          title={<><strong>Šta ako izabereš drugi potez</strong> <span className="collapsible-count">· procena po sadašnjim cenama</span></>}
        >
          <ul className="scenario-list">
            {scenarios.map((scenario, index) => (
              <li key={`${scenario.label}-${index}`} className={index === 0 ? "scenario-row is-recommended" : "scenario-row"}>
                <span className="tip-severity">{index === 0 ? "Moj izbor" : "Druga mogućnost"}</span>
                <strong>{scenario.label}</strong>
                <p>{scenario.reason}</p>
                <small>
                  {scenario.affordableNow
                    ? "Možeš odmah"
                    : scenario.moneyShortfall
                      ? `Fali ${formatGold(scenario.moneyShortfall)}`
                      : "Cena nije poznata"}
                </small>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      ) : null}

      <CollapsibleSection
        sectionId="war-or-eco"
        className="trainer-card"
        title={<><strong>Rat ili ekonomija</strong> <span className="collapsible-count">· kasniji plan</span></>}
      >
        <div className="path-split">
          <div>
            <p className="trainer-note">Ako ideš u rat</p>
            <ol className="milestone-strip">
              {advice.warPath.map((step) => (
                <li key={step.label} className={`milestone-${step.status}`}>
                  <span className="milestone-state">{pathStatusLabel(step.status)}</span>
                  <span>{step.label}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="trainer-note">Ako ostaješ na ekonomiji</p>
            <ol className="milestone-strip">
              {advice.ecoPath.map((step) => (
                <li key={step.label} className={`milestone-${step.status}`}>
                  <span className="milestone-state">{pathStatusLabel(step.status)}</span>
                  <span>{step.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </CollapsibleSection>

      {advice.warnings.length > 0 ? (
        <CollapsibleSection
          sectionId="general-warnings"
          className="trainer-card"
          title={<><strong>Opšta upozorenja</strong> <span className="collapsible-count">· {advice.warnings.length}</span></>}
        >
          <ul className="warning-list">
            {advice.warnings.map((warning) => <li key={warning}>{warning}</li>)}
          </ul>
        </CollapsibleSection>
      ) : null}

      {mode === "owner" ? (
        <p className="trainer-pin-status">
          Ovo je obeleženo kao tvoj nalog.
          <button type="button" onClick={onUnpin}>Ovo nije moj nalog</button>
        </p>
      ) : null}
    </div>
  );
}
