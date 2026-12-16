import type { PlayerProfile } from "../../../api/warera/types";

const NEWCOMER_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isNewcomer(profile: PlayerProfile, now = Date.now()) {
  const created = Date.parse(profile.createdAt ?? "");
  return !Number.isNaN(created) && now - created < NEWCOMER_DAYS * DAY_MS && profile.level <= 10;
}

export function NewcomerNudge({ profile }: { profile: PlayerProfile }) {
  if (!isNewcomer(profile)) return null;
  return (
    <div className="trainer-warning trainer-warning-positive" role="status">
      <strong>Prva nedelja: novac koji ne treba da propustiš</strong>
      <p>
        Igrači od nivoa 15 mogu novajlijama od nivoa 2 do 10 da pošalju poklon dobrodošlice: 10 do 30 novca i 20 XP. Stiže u
        poruke i čeka te 48 sati. Završi i vodiče u igri: svaki korak nosi 2 novca, a kraj vodiča 50 XP i kutiju.
      </p>
    </div>
  );
}
