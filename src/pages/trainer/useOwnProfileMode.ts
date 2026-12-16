import { useCallback, useState } from "react";
import type { PlayerProfile } from "../../api/warera/types";
import type { TrainerMode } from "../../domain/trainer/views";
import { trackEvent } from "../../lib/analytics";
import { migrateOwnProfile, pinOwnProfile, readOwnProfile, unpinOwnProfile } from "../../lib/ownProfile";
import type { OwnProfile } from "../../lib/ownProfile";

export function deriveTrainerMode(profile: PlayerProfile | null | undefined, ownProfile: OwnProfile | null): TrainerMode {
  return profile && ownProfile?.userId === profile.userId ? "owner" : "scouting";
}

export function buildPinnedProfile(profile: PlayerProfile | null | undefined): OwnProfile | null {
  if (!profile) return null;
  return { userId: profile.userId, username: profile.username };
}

export function useOwnProfileMode(profile: PlayerProfile | null | undefined) {
  const [ownProfile, setOwnProfile] = useState<OwnProfile | null>(
    () => readOwnProfile(window.localStorage) ?? migrateOwnProfile(window.localStorage),
  );
  const mode = deriveTrainerMode(profile, ownProfile);

  const pin = useCallback(() => {
    const next = buildPinnedProfile(profile);
    if (!next) return;
    pinOwnProfile(window.localStorage, next);
    setOwnProfile(next);
    trackEvent("Nalog obelezen kao svoj", profile ? { props: { level: profile.level } } : undefined);
  }, [profile]);

  const unpin = useCallback(() => {
    unpinOwnProfile(window.localStorage);
    setOwnProfile(null);
  }, []);

  return { mode, pin, unpin };
}
