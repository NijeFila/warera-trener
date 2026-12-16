import { useState } from "react";
import { buildShareSummary, estimatedAffordabilityDays } from "../../../domain/trainer/workspace";
import type { TrainerGoal } from "../../../domain/trainer/workspace";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

export function MentorSummaryButton({
  profile,
  advice,
  goal,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  goal: TrainerGoal | null;
}) {
  const [status, setStatus] = useState("");

  async function copySummary() {
    const affordabilityDays = estimatedAffordabilityDays(advice.nextInvestment?.moneyShortfall ?? null, advice.economySummary.planningIncomePerDay);
    const summary = buildShareSummary(profile, advice, affordabilityDays, goal);
    try {
      await navigator.clipboard.writeText(summary);
      setStatus("Sažetak je kopiran.");
    } catch {
      setStatus("Kopiranje nije uspelo. Probaj ponovo.");
    }
  }

  return (
    <p className="trainer-note">
      <button type="button" className="primary-button" onClick={() => void copySummary()}>
        Kopiraj sažetak za mentora
      </button>
      {status ? <span role="status">{status}</span> : null}
    </p>
  );
}
