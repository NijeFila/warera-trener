import { CollapsibleSection } from "../CollapsibleSection";
import type { TrainerAchievement } from "../../../domain/trainer/workspace";

export function AchievementList({ achievements }: { achievements: TrainerAchievement[] }) {
  const earned = achievements.filter((achievement) => achievement.earned).length;

  return (
    <CollapsibleSection
      sectionId="achievements"
      className="trainer-card"
      title={<><strong>Dostignuća</strong> <span className="collapsible-count">· {earned}/{achievements.length}</span></>}
    >
      <ol className="achievement-list">
        {achievements.map((achievement) => (
          <li key={achievement.id} className={achievement.earned ? "is-earned" : "is-locked"}>
            <span aria-hidden="true">{achievement.earned ? "✓" : "○"}</span>
            <span><strong>{achievement.label}</strong><small>{achievement.body}</small></span>
            <span className="sr-only">{achievement.earned ? "osvojeno" : "još nije osvojeno"}</span>
          </li>
        ))}
      </ol>
    </CollapsibleSection>
  );
}
