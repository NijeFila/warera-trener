import { SkillLevelBar } from "./SkillLevelBar";
import { skillColorVar, skillDescription, skillIcon, skillStatusLabel } from "./skillPresentation";
import type { DisplaySkillCode } from "../../../domain/trainer/workspace";

export function SkillGameCard({
  code,
  label,
  value,
  currentLevel,
  targetLevel,
  targetNote,
  compact = false,
}: {
  code: DisplaySkillCode;
  label: string;
  value: number;
  currentLevel: number;
  targetLevel: number | null;
  targetNote?: string | null;
  compact?: boolean;
}) {
  const colorVar = skillColorVar(code);

  return (
    <article className={`skill-game-card${compact ? " skill-game-card-compact" : ""}`}>
      <p className="skill-game-heading">
        <span className="skill-game-icon" style={{ color: colorVar }} aria-hidden="true">{skillIcon(code)}</span>
        <span className="skill-game-value" style={{ color: colorVar }}>{value}</span>
        <span className="skill-game-title">{label}</span>
      </p>
      <p className="skill-game-chips">
        <span className="skill-game-chip">sada level {currentLevel}</span>
        {targetLevel !== null ? (
          <span className="skill-game-chip">cilj level {targetLevel}</span>
        ) : (
          <span className="skill-game-chip skill-game-chip-muted">bez prioriteta</span>
        )}
      </p>
      <SkillLevelBar label={label} currentLevel={currentLevel} targetLevel={targetLevel} colorVar={colorVar} compact={compact} />
      {!compact ? <p className="skill-game-description">{skillDescription(code)}</p> : null}
      <p className="skill-game-status">{skillStatusLabel(currentLevel, targetLevel)}</p>
      {targetNote ? <p className="skill-game-target-note">{targetNote}</p> : null}
      {!compact ? (
        <p className="skill-game-footnote">
          Obojene kućice su trenutni nivoi, a broj u njima je taj nivo. Oivičena kućica je cilj koji trener sada juri.
        </p>
      ) : null}
    </article>
  );
}
