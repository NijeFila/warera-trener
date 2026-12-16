import { useMemo, useState } from "react";
import type { GameConfigResponse, PlayerProfile } from "../api/warera/types";
import {
  claimedFromProfile,
  estimateLevelDates,
  MAX_LEVEL,
  masteryPointsAtLevel,
  SKILL_POINT_MAX_LEVEL,
  xpScheduleFromRules,
} from "../domain/levelEstimator";
import { MilestoneBoard } from "./MilestoneBoard";

function formatEstimateDate(date: Date) {
  return new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function daysLabel(days: number) {
  if (days === 0) return "danas";
  if (days === 1) return "sutra";
  return `za ${days} dana`;
}

function xpLabel(value: number) {
  return Math.round(value).toLocaleString("sr-RS");
}

export function LevelEstimator({ profile, rules }: { profile: PlayerProfile; rules: GameConfigResponse }) {
  const publicClaims = useMemo(
    () => claimedFromProfile(profile.missionSets, profile.progression.lastDailyRewardClaimedAt),
    [profile.missionSets, profile.progression.lastDailyRewardClaimedAt],
  );
  const [dailyMissionsClaimed, setDailyMissionsClaimed] = useState(publicClaims.dailyMissions);
  const [dailyRewardClaimed, setDailyRewardClaimed] = useState(publicClaims.dailyReward);
  const [weeklyClaimed, setWeeklyClaimed] = useState(publicClaims.weekly);
  const [monthlyClaimed, setMonthlyClaimed] = useState(publicClaims.monthly);

  const xpSchedule = xpScheduleFromRules(rules);
  const isMasteryRange = profile.level >= SKILL_POINT_MAX_LEVEL;

  const estimates = useMemo(
    () =>
      estimateLevelDates({
        totalXp: profile.totalXp,
        currentLevel: profile.level,
        todayDailyXp:
          (dailyMissionsClaimed ? 0 : xpSchedule.dailyMissionXp) + (dailyRewardClaimed ? 0 : xpSchedule.dailyRewardXp),
        dailyXp: xpSchedule.dailyTotalXp,
        weeklyXp: xpSchedule.weeklyMissionXp,
        monthlyXp: xpSchedule.monthlyMissionXp,
        weeklyClaimed,
        monthlyClaimed,
      }).slice(0, isMasteryRange ? 6 : 30),
    [dailyMissionsClaimed, dailyRewardClaimed, isMasteryRange, monthlyClaimed, profile.level, profile.totalXp, weeklyClaimed, xpSchedule],
  );

  if (profile.level >= MAX_LEVEL) {
    return (
      <section className="level-estimator panel" aria-labelledby="level-estimator-title">
        <div className="panel-header tight-header">
          <p className="panel-kicker">Napredovanje</p>
          <h2 id="level-estimator-title">Dostigao si najviši nivo</h2>
          <p>Nivo {MAX_LEVEL} je kraj. Imaš svih {masteryPointsAtLevel(MAX_LEVEL)} mastery poena.</p>
        </div>
        <MilestoneBoard profile={profile} />
      </section>
    );
  }

  const nextLevel = estimates[0];
  const dailyAverage = xpSchedule.dailyTotalXp + xpSchedule.weeklyMissionXp / 7 + xpSchedule.monthlyMissionXp / 30;

  return (
    <section className="level-estimator panel" aria-labelledby="level-estimator-title">
      <div className="level-estimator-controls">
        <div className="panel-header tight-header">
          <p className="panel-kicker">Napredovanje</p>
          <h2 id="level-estimator-title">Kada prelaziš sledeće nivoe</h2>
          <p>Od trenutnih {xpLabel(profile.totalXp)} XP, ako svaki dan završiš misije i pokupiš dnevnu nagradu.</p>
        </div>

        {nextLevel ? (
          <div className="level-estimator-highlight" aria-live="polite">
            <span>Sledeći nivo</span>
            <strong>Nivo {nextLevel.level}, {daysLabel(nextLevel.daysAway)}</strong>
            <p>{formatEstimateDate(nextLevel.date)}</p>
          </div>
        ) : null}

        <fieldset className="mission-progress-fields">
          <legend>Već pokupljeno</legend>
          <label>
            <input type="checkbox" checked={dailyMissionsClaimed} onChange={(event) => setDailyMissionsClaimed(event.target.checked)} />
            <span>Današnji set dnevnih misija</span>
          </label>
          <label>
            <input type="checkbox" checked={dailyRewardClaimed} onChange={(event) => setDailyRewardClaimed(event.target.checked)} />
            <span>Današnja dnevna nagrada</span>
          </label>
          <label>
            <input type="checkbox" checked={weeklyClaimed} onChange={(event) => setWeeklyClaimed(event.target.checked)} />
            <span>Ovonedeljni set nedeljnih misija</span>
          </label>
          <label>
            <input type="checkbox" checked={monthlyClaimed} onChange={(event) => setMonthlyClaimed(event.target.checked)} />
            <span>Ovomesečni set mesečnih misija</span>
          </label>
        </fieldset>

        <ul className="level-estimator-sources" aria-label="Izvori XP-a">
          <li><span>Dnevne misije</span><strong>{xpLabel(xpSchedule.dailyMissionXp)} XP dnevno</strong></li>
          <li><span>Dnevna nagrada</span><strong>{xpLabel(xpSchedule.dailyRewardXp)} XP dnevno</strong></li>
          <li><span>Nedeljne misije</span><strong>{xpLabel(xpSchedule.weeklyMissionXp)} XP nedeljno</strong></li>
          {xpSchedule.monthlyMissionXp > 0 ? (
            <li><span>Mesečne misije</span><strong>{xpLabel(xpSchedule.monthlyMissionXp)} XP mesečno</strong></li>
          ) : null}
        </ul>

        <p className="level-estimator-note">
          To je oko {xpLabel(dailyAverage)} XP dnevno. Kvačice su popunjene iz tvog profila; promeni ih ako si u
          međuvremenu nešto preuzeo.
          {isMasteryRange ? " Posle nivoa 50 svaki nivo daje jedan mastery poen umesto skill poena." : ""}
        </p>
      </div>

      <div className="level-estimator-results">
        <div className="level-estimator-table-head" aria-hidden="true">
          <span>Nivo</span><span>Procenjeni datum</span><span>{isMasteryRange ? "Mastery poeni" : "Skill poeni"}</span>
        </div>
        <ol aria-label="Procenjeni datumi nivoa">
          {estimates.map((estimate) => (
            <li key={estimate.level}>
              <strong>{estimate.level}</strong>
              <span>{formatEstimateDate(estimate.date)} <small>{daysLabel(estimate.daysAway)}</small></span>
              <span>{isMasteryRange ? masteryPointsAtLevel(estimate.level) : estimate.totalSkillPoints}</span>
            </li>
          ))}
        </ol>
      </div>

      <MilestoneBoard profile={profile} />
    </section>
  );
}
