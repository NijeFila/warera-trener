import { trackEvent } from "../../lib/analytics";
import { bottleneckText, marketStatusText } from "./headerStats";
import { companyNoun, proxyImageUrl } from "../../shared/format";
import type { TrainerAdvice } from "../../domain/trainer/recommend";
import type { PlayerProfile } from "../../api/warera/types";

function formatGold(value: number) {
  return `${Math.round(value).toLocaleString("sr-RS")} G`;
}

export function TrainerStickyHeader({
  profile,
  username,
  move,
  showMove,
  advice,
  marketMinLevel,
}: {
  profile: PlayerProfile | null;
  username: string;
  move: string | null;
  showMove: boolean;
  advice: TrainerAdvice | null;
  marketMinLevel: number | null | undefined;
}) {
  const active = profile ? Math.min(profile.companies.length, profile.companyLimit) : 0;

  return (
    <header className={`trainer-sticky${showMove ? " is-condensed" : ""}`}>
      <div className="trainer-sticky-identity">
        {profile ? (
          <a
            className="trainer-avatar"
            href={`https://app.warera.io/user/${profile.userId}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Otvori WarEra profil igrača ${profile.username} u novom tabu`}
            title="Otvori WarEra profil"
            onClick={() => trackEvent("Otvoren WarEra profil", { props: { location: "profile-avatar" } })}
          >
            <span aria-hidden="true">{profile.username.slice(0, 1).toUpperCase()}</span>
            {profile.avatarUrl ? <img src={proxyImageUrl(profile.avatarUrl)} alt="" /> : null}
          </a>
        ) : (
          <span className="trainer-avatar" aria-hidden="true">
            <span>{username.slice(0, 1).toUpperCase()}</span>
          </span>
        )}
        <div className="trainer-sticky-copy">
          <h1 className="trainer-name" tabIndex={-1}>{profile?.username ?? username}</h1>
          {profile ? (
            <p className="trainer-sticky-figures">
              <span>nivo {profile.level}</span>
              <span>{formatGold(profile.money)}</span>
              <span>{active} od {profile.companyLimit} {companyNoun(profile.companyLimit)}</span>
              <span>market: {marketStatusText(profile, marketMinLevel)}</span>
              <span>koči: {bottleneckText(advice)}</span>
            </p>
          ) : null}
        </div>
        {showMove && move ? <p className="trainer-sticky-move">{move}</p> : null}
      </div>
    </header>
  );
}
