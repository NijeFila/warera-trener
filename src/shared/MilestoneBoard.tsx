import type { PlayerProfile } from "../api/warera/types";

function amount(value: number) {
  return value.toLocaleString("sr-RS");
}

export function MilestoneBoard({ profile }: { profile: PlayerProfile }) {
  return (
    <div className="milestone-board" aria-labelledby="milestone-board-title">
      <div className="panel-header tight-header">
        <p className="panel-kicker">Prekretnice</p>
        <h3 id="milestone-board-title">Drugi izvor XP-a pored misija</h3>
        <p>
          Prekretnice se pune same dok igraš: rad zaposlenih, trening, otvaranje kutija, rastavljanje opreme i
          ostalo. Nivo n prekretnice nosi 10 × n XP, ali tek kada ga preuzmeš u igri.
        </p>
      </div>

      <ul className="milestone-summary">
        <li><span>Preuzetih nivoa</span><strong>{amount(profile.progression.milestoneTiersClaimed)}</strong></li>
        <li><span>XP iz prekretnica</span><strong>{amount(profile.progression.milestoneXpClaimed)}</strong></li>
      </ul>
    </div>
  );
}
