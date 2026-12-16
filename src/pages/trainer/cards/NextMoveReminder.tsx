import { useState } from "react";
import { estimatedAffordabilityDays } from "../../../domain/trainer/workspace";
import { addProfileReminder } from "../reminders";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

// Lives here rather than in the header's ToolsDrawer because it needs profile advice (money
// shortfall, daily income); it writes to the per-profile reminders key the drawer reads.
export function NextMoveReminder({ profile, advice }: { profile: PlayerProfile; advice: TrainerAdvice }) {
  const [status, setStatus] = useState("");
  const affordabilityDays = estimatedAffordabilityDays(advice.nextInvestment?.moneyShortfall ?? null, advice.economySummary.planningIncomePerDay);

  if (affordabilityDays === null) return null;

  function remind() {
    addProfileReminder(window.localStorage, profile.userId, {
      id: "affordable",
      label: `Proveri da li sada možeš da uradiš potez: ${advice.nextInvestment?.label ?? advice.headline}.`,
      dueAt: new Date(Date.now() + affordabilityDays! * 24 * 60 * 60 * 1_000).toISOString(),
    });
    setStatus("Podsetnik je sačuvan. Otvori „Moje stvari” da ga vidiš ili obrišeš.");
  }

  return (
    <p className="trainer-note">
      <button type="button" className="secondary-button" onClick={remind}>
        Podseti me za sledeći potez · za oko {affordabilityDays} dana
      </button>
      {status ? <span role="status">{status}</span> : null}
    </p>
  );
}
