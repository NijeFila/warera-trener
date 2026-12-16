import { GLOSSARY } from "../../../lib/glossary";
import { InfoTooltip } from "../../../shared/InfoTooltip";
import { SkillGameCard } from "./SkillGameCard";
import { focusSkillSummary } from "../../../domain/trainer/workspace";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { GameConfigResponse, PlayerProfile } from "../../../api/warera/types";

const SKILL_PLAN_MAX_LEVEL = 25;

export function SkillFocusCard({
  advice,
  profile,
  rules,
}: {
  advice: TrainerAdvice;
  profile: PlayerProfile;
  rules: GameConfigResponse | undefined;
}) {
  if (profile.level > SKILL_PLAN_MAX_LEVEL) {
    return (
      <section className="trainer-card" aria-labelledby="skill-focus-title">
        <h3 id="skill-focus-title">Sledeći skill poen</h3>
        <p>Za ovaj nivo nemam unapred zadat redosled skillova. Firme i resurse i dalje pratim.</p>
      </section>
    );
  }

  const skill = focusSkillSummary(profile, rules, advice.nextSkill);

  return (
    <section className="trainer-card" aria-labelledby="skill-focus-title">
      <h3 id="skill-focus-title">Sledeći skill poen</h3>
      {advice.skillWarning ? <p className="trainer-warning" role="alert">{advice.skillWarning}</p> : null}
      {advice.skillSavingTip ? <p className="trainer-tip">{advice.skillSavingTip}</p> : null}
      <SkillGameCard
        code={skill.code}
        label={skill.label}
        value={skill.value}
        currentLevel={skill.currentLevel}
        targetLevel={skill.targetLevel}
        targetNote={advice.nextSkillReason}
      />
      <p className="trainer-note">
        Poene ne troši na nešto drugo dok ovaj cilj ne popuniš.
        <InfoTooltip label={GLOSSARY.automatizacija.label}>{GLOSSARY.automatizacija.body}</InfoTooltip>
      </p>
    </section>
  );
}
