import type { CSSProperties } from "react";

// One box per level, capped at ten. Every box keeps its numeral so filled, target and empty states
// do not depend on colour alone.
export function SkillLevelBar({
  label,
  currentLevel,
  targetLevel,
  colorVar,
  compact = false,
}: {
  label: string;
  currentLevel: number;
  targetLevel: number | null;
  colorVar: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`skill-level-bar${compact ? " skill-level-bar-compact" : ""}`}
      style={{ "--skill-accent": colorVar } as CSSProperties}
      aria-label={`${label}: sada nivo ${currentLevel}${targetLevel !== null ? `, cilj nivo ${targetLevel}` : ""}`}
    >
      {Array.from({ length: 10 }, (_, index) => {
        const level = index + 1;
        const filled = level <= Math.min(currentLevel, 10);
        const isTarget = targetLevel !== null && level === Math.min(targetLevel, 10);
        const classes = ["skill-level-box", filled ? "is-filled" : null, isTarget ? "is-target" : null].filter(Boolean).join(" ");
        return (
          <span key={level} className={classes}>
            {level}
          </span>
        );
      })}
    </div>
  );
}
