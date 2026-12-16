import type { DisplaySkillCode } from "../../../domain/trainer/workspace";

// Colours live in src/styles/tokens.css as --skill-<code>.
export function skillColorVar(code: DisplaySkillCode): string {
  return `var(--skill-${code})`;
}

export function skillIcon(code: DisplaySkillCode): string {
  switch (code) {
    case "production":
      return "⛏";
    case "energy":
      return "⚡";
    case "companies":
      return "🏭";
    case "management":
      return "👥";
  }
}

export function skillDescription(code: DisplaySkillCode): string {
  switch (code) {
    case "production":
      return "Poeni proizvodnje koje dobijaš za svaki samostalni rad.";
    case "energy":
      return "Energija za samostalni rad, zapošljavanje i trening, 10 po akciji.";
    case "companies":
      return "Broj firmi koje možeš da poseduješ.";
    case "management":
      return "+2% proizvodnje zaposlenih po poenu, bolje karte na treningu i plata menadžera.";
  }
}

export function skillStatusLabel(currentLevel: number, targetLevel: number | null): string {
  if (targetLevel === null) return "nije prioritet sada";
  if (targetLevel > currentLevel) return `diži do levela ${targetLevel}`;
  if (targetLevel < currentLevel) return `iznad plana, cilj je level ${targetLevel}`;
  return `na planu, cilj je level ${targetLevel}`;
}
