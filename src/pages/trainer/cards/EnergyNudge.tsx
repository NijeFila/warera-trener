import { formatSmallGold } from "../formatGold";
import { formatHours } from "../formatHours";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";

const NEARLY_FULL_SHARE = 0.9;

// Self-work is most of a beginner's income and a full bar wastes regeneration, so speak up only
// when it is (nearly) full, as of the last profile read.
export function EnergyNudge({ advice }: { advice: TrainerAdvice }) {
  const selfWork = advice.selfWork;
  if (!selfWork || selfWork.energyShare < NEARLY_FULL_SHARE) return null;

  const full = selfWork.energyShare >= 1;
  const worth = selfWork.valuePerAction !== null ? `, oko ${formatSmallGold(selfWork.valuePerAction * selfWork.actionsNow)}` : "";

  return (
    <div className="trainer-warning" role="status">
      <strong>{full ? "Energija ti je puna" : `Energija se puni za ${formatHours(selfWork.hoursUntilFull)}`}</strong>
      <p>
        Imaš energije za {selfWork.actionsNow} samostalnih radova{worth}. Potroši je pre nego što obnova propadne.
      </p>
    </div>
  );
}
