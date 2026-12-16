import { CollapsibleSection } from "../CollapsibleSection";
import { SkillGameCard } from "./SkillGameCard";
import { otherSkills } from "../../../domain/trainer/workspace";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { GameConfigResponse, PlayerProfile } from "../../../api/warera/types";

// Safe for scouted profiles too: built only from the profile's skills and the public skill
// roadmap, never stored history.
export function OtherSkills({
  profile,
  advice,
  rules,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  rules: GameConfigResponse | undefined;
}) {
  const others = otherSkills(profile, rules, advice.skillRoadmap, advice.nextSkill.code);
  if (others.length === 0) return null;

  return (
    <CollapsibleSection
      sectionId="other-skills"
      className="trainer-card"
      title={<><strong>Ostale veštine</strong> <span className="collapsible-count">· {others.length}</span></>}
    >
      <ul className="other-skills-list">
        {others.map((skill) => (
          <li key={skill.code}>
            <SkillGameCard
              code={skill.code}
              label={skill.label}
              value={skill.value}
              currentLevel={skill.currentLevel}
              targetLevel={skill.targetLevel}
              targetNote={skill.nextLabel ? `sledeće: ${skill.nextLabel}` : null}
              compact
            />
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  );
}
