import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

const RECOVERY_MAX_LEVEL = 25;

// A beginner needs a course correction with a skill warning (points spent off the beginner plan)
// or more than one setup warning (first companies in the wrong order).
export function needsRecovery(profile: PlayerProfile, advice: TrainerAdvice): boolean {
  return profile.level <= RECOVERY_MAX_LEVEL && Boolean(advice.skillWarning || advice.setupWarnings.length > 1);
}

export function recoveryMessage(advice: TrainerAdvice): string | null {
  return advice.skillWarning ?? advice.setupWarnings[0] ?? null;
}
