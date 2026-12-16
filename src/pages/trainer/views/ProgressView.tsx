import { useMemo, useState } from "react";
import { LevelEstimator } from "../../../shared/LevelEstimator";
import {
  buildAchievements,
  buildLessons,
  buildProgressReport,
  buildTrainerGoals,
  createProgressSnapshot,
  suggestedGoalId,
} from "../../../domain/trainer/workspace";
import type { GoalId, ProgressSnapshot } from "../../../domain/trainer/workspace";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { TrainerMode } from "../../../domain/trainer/views";
import type { GameConfigResponse, PlayerProfile } from "../../../api/warera/types";
import type { WealthPoint } from "../../../api/wealthHistory";
import { readTrainerLocal } from "../../../lib/trainerBackup";
import { AchievementList } from "../cards/AchievementList";
import { JournalCard } from "../cards/JournalCard";
import { MentorSummaryButton } from "../cards/MentorSummaryButton";
import { WealthSparkline } from "../cards/WealthSparkline";

type ProgressViewProps = {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  rules: GameConfigResponse;
  marketMinLevel: number;
  snapshots: ProgressSnapshot[];
  wealthHistory: WealthPoint[];
  mode: TrainerMode;
  onPin: () => void;
};

function signed(value: number) {
  return `${value >= 0 ? "+" : "−"}${Math.abs(Math.round(value)).toLocaleString("sr-RS")}`;
}

export function ProgressView({
  profile,
  advice,
  rules,
  marketMinLevel,
  snapshots,
  wealthHistory,
  mode,
  onPin,
}: ProgressViewProps) {
  const storagePrefix = `warera-trener-workspace-${profile.userId}`;
  const goalStorageKey = `${storagePrefix}-goal`;
  const isOwner = mode === "owner";
  const [goalId, setGoalIdState] = useState<GoalId>(
    () => readTrainerLocal<GoalId | null>(window.localStorage, goalStorageKey, null) ?? suggestedGoalId(profile, marketMinLevel),
  );
  const selectGoal = (id: GoalId) => {
    setGoalIdState(id);
    window.localStorage.setItem(goalStorageKey, JSON.stringify(id));
  };
  const [range, setRange] = useState<7 | 30>(7);
  const goals = useMemo(() => buildTrainerGoals(profile, advice, marketMinLevel), [advice, marketMinLevel, profile]);
  const goal = goals.find((item) => item.id === goalId) ?? goals[0];
  const completedLessonIds = useMemo(
    () => (isOwner ? readTrainerLocal<string[]>(window.localStorage, `${storagePrefix}-lessons`, []) : []),
    [isOwner, storagePrefix],
  );
  const completedLearningDays = useMemo(
    () => (isOwner ? readTrainerLocal<string[]>(window.localStorage, `${storagePrefix}-learning-days`, []) : []),
    [isOwner, storagePrefix],
  );
  const learning = useMemo(() => {
    const lessons = buildLessons(profile, advice);
    const masteredLessons = lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
    const journeyComplete = profile.level >= 25 && lessons.length > 0 && masteredLessons >= lessons.length;
    return { completedDays: completedLearningDays.length, masteredLessons, journeyComplete };
  }, [advice, completedLearningDays, completedLessonIds, profile]);
  const achievements = useMemo(
    () => buildAchievements(profile, learning, marketMinLevel),
    [learning, marketMinLevel, profile],
  );
  const report = buildProgressReport(snapshots, createProgressSnapshot(profile), range);

  return (
    <div className="trainer-stack">
      <section className="trainer-card" aria-labelledby="levels-title">
        <h3 id="levels-title">Sledeći nivoi</h3>
        <LevelEstimator key={profile.userId} profile={profile} rules={rules} />
      </section>

      {!isOwner ? (
        <p className="trainer-pin-offer">
          Ovo su podaci koje vidi svako. Cilj, dnevni izveštaj, dostignuća i beleške pamtim samo za nalog koji obeležiš kao svoj.
          <button type="button" className="secondary-button" onClick={onPin}>Ovo je moj nalog</button>
        </p>
      ) : null}

      <section className="trainer-card" aria-labelledby="trend-title">
        <h3 id="trend-title">Vrednost naloga</h3>
        <WealthSparkline history={wealthHistory} wealth={profile.wealth} />
      </section>

      {isOwner ? (
        <>
          <section className="trainer-card" aria-labelledby="goal-title">
            <h3 id="goal-title">Moj cilj</h3>
            <div className="goal-picker">
              {goals.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`goal-option${item.id === goal.id ? " is-active" : ""}`}
                  aria-pressed={item.id === goal.id}
                  onClick={() => selectGoal(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p>{goal.plainReason}</p>
            <p className="goal-progress-label"><strong>{goal.currentLabel}</strong>{goal.etaDays ? <span>oko {goal.etaDays} dana</span> : null}</p>
          </section>

          <section className="trainer-card" aria-labelledby="report-title">
            <h3 id="report-title">Napredak</h3>
            <div className="range-switch" role="radiogroup" aria-label="Period izveštaja">
              {[7, 30].map((days) => (
                <button
                  key={days}
                  type="button"
                  role="radio"
                  aria-checked={range === days}
                  className={`range-option${range === days ? " is-active" : ""}`}
                  onClick={() => setRange(days as 7 | 30)}
                >
                  {days} dana
                </button>
              ))}
            </div>
            {report.change === null ? (
              <p>Nemam još dovoljno zapisa za ovaj period. Vrati se za koji dan.</p>
            ) : (
              <ul className="change-list">
                <li><span>Nivo</span><strong>{signed(report.change.level)}</strong></li>
                <li><span>Vrednost naloga</span><strong>{signed(report.change.wealth)} G</strong></li>
                <li><span>Firme</span><strong>{signed(report.change.companies)}</strong></li>
                <li><span>Automatizacija</span><strong>{signed(report.change.automation)}</strong></li>
              </ul>
            )}
          </section>

          <AchievementList achievements={achievements} />
          <JournalCard userId={profile.userId} />
          <MentorSummaryButton profile={profile} advice={advice} goal={goal} />
        </>
      ) : null}
    </div>
  );
}
