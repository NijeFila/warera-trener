import { useEffect, useState } from "react";
import type { PlayerProfile } from "../../api/warera/types";
import type { TrainerMode, TrainerView } from "../../domain/trainer/views";
import { createProgressSnapshot, upsertDailySnapshot } from "../../domain/trainer/workspace";
import type { ProgressSnapshot } from "../../domain/trainer/workspace";
import { readTrainerLocal } from "../../lib/trainerBackup";

// Napredak is own-profile only (see availableViews), so capturing only there guarantees a scouted
// profile never has workspace snapshots written to the reader's localStorage.
export function shouldCaptureDailySnapshot(
  activeView: TrainerView,
  mode: TrainerMode,
  profile: PlayerProfile | null | undefined,
): profile is PlayerProfile {
  return activeView === "napredak" && mode === "owner" && Boolean(profile);
}

export function useDailyProgressSnapshots(
  activeView: TrainerView,
  mode: TrainerMode,
  profile: PlayerProfile | null | undefined,
) {
  const [snapshots, setSnapshots] = useState<ProgressSnapshot[]>([]);
  useEffect(() => {
    // Reading stored history is safe on any view (it only runs for the pinned own profile), so
    // "Od prethodne posete" on Sada can show it. Writing stays gated to Napredak
    // (shouldCaptureDailySnapshot).
    if (mode !== "owner" || !profile) {
      setSnapshots([]);
      return;
    }

    const snapshotsKey = `warera-trener-workspace-${profile.userId}-snapshots`;
    const existing = readTrainerLocal<ProgressSnapshot[]>(window.localStorage, snapshotsKey, []);
    if (!shouldCaptureDailySnapshot(activeView, mode, profile)) {
      setSnapshots(existing);
      return;
    }

    const next = upsertDailySnapshot(existing, createProgressSnapshot(profile));
    window.localStorage.setItem(snapshotsKey, JSON.stringify(next));
    setSnapshots(next);
    // One capture per profile and day: depend on the profile identity, not its data, so refetches
    // do not rewrite the entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, mode, profile?.userId]);

  return snapshots;
}
