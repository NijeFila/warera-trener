import { compareProgress, createProgressSnapshot, latestPriorDaySnapshot } from "../../../domain/trainer/workspace";
import type { ProgressSnapshot } from "../../../domain/trainer/workspace";
import type { PlayerProfile } from "../../../api/warera/types";

function signed(value: number) {
  return `${value >= 0 ? "+" : "−"}${Math.abs(Math.round(value)).toLocaleString("sr-RS")}`;
}

// Own profile only (see NowView): useDailyProgressSnapshots records history for the pinned
// profile alone.
export function SinceLastVisit({ profile, snapshots }: { profile: PlayerProfile; snapshots: ProgressSnapshot[] }) {
  const previous = latestPriorDaySnapshot(snapshots);
  const change = previous ? compareProgress(previous, createProgressSnapshot(profile)) : null;

  return (
    <section className="trainer-card" aria-labelledby="since-visit-title">
      <h3 id="since-visit-title">Od prethodne posete</h3>
      {change === null ? (
        <p>Otvori profil ponovo sutra i ovde ćeš videti šta se promenilo.</p>
      ) : (
        <ul className="change-list">
          <li><span>Nivo</span><strong>{signed(change.level)}</strong></li>
          <li><span>Vrednost naloga</span><strong>{signed(change.wealth)} G</strong></li>
          <li><span>Firme</span><strong>{signed(change.companies)}</strong></li>
          <li><span>Automatizacija</span><strong>{signed(change.automation)}</strong></li>
        </ul>
      )}
    </section>
  );
}
