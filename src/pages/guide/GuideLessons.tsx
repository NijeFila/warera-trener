import { useEffect, useMemo, useState } from "react";
import { useDatesQuery, usePricesQuery, useProfileQuery, useRulesQuery } from "../../api/warera/queries";
import { createTrainerAdvice } from "../../domain/trainer/recommend";
import { buildDailyLessons, buildLessons } from "../../domain/trainer/workspace";
import { trackEvent } from "../../lib/analytics";
import { readOwnProfile } from "../../lib/ownProfile";
import { readTrainerLocal } from "../../lib/trainerBackup";

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function clampPercent(value: number) {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

const STAGE_LABELS = ["Osnove do marketa", "Prve firme i market", "Stabilna ekonomija", "Samostalni igrač"] as const;

function stageLabel(level: number) {
  if (level < 7) return STAGE_LABELS[0];
  if (level < 13) return STAGE_LABELS[1];
  if (level < 19) return STAGE_LABELS[2];
  return STAGE_LABELS[3];
}

// /vodic has no per-profile route, so lessons render only for the profile pinned as the visitor's
// own. Progress keys (`warera-trener-workspace-<userId>-lessons` etc.) must match the suffixes
// src/lib/trainerBackup.ts validates, or readTrainerLocal drops them.
export function GuideLessons() {
  const ownProfile = useMemo(() => readOwnProfile(window.localStorage), []);
  const profileQuery = useProfileQuery(ownProfile?.username ?? "");
  const datesQuery = useDatesQuery();
  const pricesQuery = usePricesQuery();
  const rulesQuery = useRulesQuery();
  const profile = profileQuery.data ?? null;

  const advice = useMemo(() => {
    if (!profile || !pricesQuery.data || !rulesQuery.data || !datesQuery.data) return null;
    return createTrainerAdvice(profile, pricesQuery.data, rulesQuery.data, datesQuery.data);
  }, [profile, pricesQuery.data, rulesQuery.data, datesQuery.data]);

  const storagePrefix = profile ? `warera-trener-workspace-${profile.userId}` : null;
  const lessonsKey = storagePrefix ? `${storagePrefix}-lessons` : null;
  const todayKey = storagePrefix ? `${storagePrefix}-lessons-${localDateKey()}` : null;
  const learningDaysKey = storagePrefix ? `${storagePrefix}-learning-days` : null;

  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [completedToday, setCompletedToday] = useState<string[]>([]);
  const [completedLearningDays, setCompletedLearningDays] = useState<string[]>([]);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [lessonStatus, setLessonStatus] = useState("");

  useEffect(() => {
    if (!lessonsKey || !todayKey || !learningDaysKey) return;
    setCompletedLessons(readTrainerLocal(window.localStorage, lessonsKey, []));
    setCompletedToday(readTrainerLocal(window.localStorage, todayKey, []));
    setCompletedLearningDays(readTrainerLocal(window.localStorage, learningDaysKey, []));
  }, [lessonsKey, todayKey, learningDaysKey]);

  const lessons = useMemo(() => (profile && advice ? buildLessons(profile, advice) : []), [profile, advice]);
  const dailyLessons = useMemo(
    () => (profile && advice ? buildDailyLessons(profile, advice, localDateKey()) : []),
    [profile, advice],
  );
  const lesson = dailyLessons.find((item) => !completedToday.includes(item.id)) ?? null;
  const masteredLessonCount = lessons.filter((item) => completedLessons.includes(item.id)).length;
  const learningJourneyComplete = Boolean(profile) && (profile?.level ?? 0) >= 25 && masteredLessonCount >= lessons.length;

  function finishLesson(answer: number) {
    if (!lesson || !lessonsKey || !todayKey || !learningDaysKey) return;
    setQuizAnswer(answer);
    if (answer !== lesson.correctAnswer) {
      setLessonStatus("Nije još. Pročitaj kratko objašnjenje i probaj ponovo.");
      return;
    }

    const nextMastered = [...new Set([...completedLessons, lesson.id])];
    const nextToday = [...new Set([...completedToday, lesson.id])];
    setCompletedLessons(nextMastered);
    setCompletedToday(nextToday);
    window.localStorage.setItem(lessonsKey, JSON.stringify(nextMastered));
    window.localStorage.setItem(todayKey, JSON.stringify(nextToday));
    if (nextToday.length >= dailyLessons.length) {
      const today = localDateKey();
      const nextDays = [...new Set([...completedLearningDays, today])];
      setCompletedLearningDays(nextDays);
      window.localStorage.setItem(learningDaysKey, JSON.stringify(nextDays));
      setLessonStatus(`${lesson.explanation} Završio si današnji trening znanja.`);
    } else {
      setLessonStatus(`${lesson.explanation} Otvoreno je sledeće pitanje.`);
    }
    setQuizAnswer(null);
    trackEvent("Zavrsena kratka lekcija", { props: { lesson: lesson.id } });
  }

  if (!ownProfile) {
    return (
      <p className="guide-note">
        Otvori svoj profil i obeleži ga kao svoj nalog da bi ovde video dnevne lekcije i kviz prilagođen tvom nivou.
      </p>
    );
  }

  if (profileQuery.isLoading || !profile || !advice) {
    return <p className="guide-note">{profileQuery.isError ? "Lekcije trenutno nisu dostupne." : "Učitavam tvoje lekcije…"}</p>;
  }

  return lesson ? (
    <article className="micro-lesson">
      <div className="daily-section-title">
        <span className="signal-label">Današnji trening znanja</span>
        <span>{completedToday.length}/{dailyLessons.length} danas</span>
      </div>
      <div className="learning-journey-progress">
        <span>
          <strong>{stageLabel(profile.level)}</strong>
          <small>{masteredLessonCount}/{lessons.length} pitanja savladano</small>
        </span>
        <div aria-label={`${masteredLessonCount} od ${lessons.length} pitanja savladano`}>
          <i style={{ width: clampPercent(masteredLessonCount / Math.max(1, lessons.length)) }} />
        </div>
      </div>
      <h3>{lesson.title}</h3>
      <p>{lesson.body}</p>
      <fieldset>
        <legend>{lesson.question}</legend>
        {lesson.answers.map((answer, index) => (
          <button key={answer} type="button" className={quizAnswer === index ? "wrong" : ""} onClick={() => finishLesson(index)}>
            <span>{String.fromCharCode(65 + index)}</span>
            {answer}
          </button>
        ))}
      </fieldset>
      {lessonStatus ? (
        <p className={quizAnswer === null ? "lesson-answer correct" : "lesson-answer wrong"} role="status">
          {lessonStatus}
        </p>
      ) : null}
    </article>
  ) : (
    <section className="lessons-complete">
      <span aria-hidden="true">✓</span>
      <h3>{learningJourneyComplete ? "Završio si ceo put učenja" : "Današnji trening je završen"}</h3>
      <p>
        {learningJourneyComplete
          ? "Savladao si početnički program do nivoa 25. Nemam više osnovnih lekcija za ovaj nalog."
          : `Savladao si ${masteredLessonCount} od ${lessons.length} otključanih pitanja. Sutra dobijaš novu kombinaciju za svoj nivo.`}
      </p>
      {lessonStatus ? <p className="lesson-complete-status" role="status">{lessonStatus}</p> : null}
      {!learningJourneyComplete ? <small>Vrati se sutra. Današnji napredak je sačuvan u ovom browseru.</small> : null}
    </section>
  );
}
