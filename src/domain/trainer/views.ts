import type { PlayerProfile } from "../../api/warera/types";

export type TrainerView = "sada" | "ekonomija" | "market" | "napredak";
export type TrainerMode = "owner" | "scouting";

export const TRAINER_VIEW_LABELS: Record<TrainerView, string> = {
  sada: "Sada",
  ekonomija: "Ekonomija",
  market: "Market",
  napredak: "Napredak",
};

// Market follows the in-game level gate (the feature does not exist below it); the other views are
// always listed.
export function availableViews(profile: PlayerProfile, marketMinLevel: number): TrainerView[] {
  const views: TrainerView[] = ["sada", "ekonomija"];
  if (profile.level >= marketMinLevel) views.push("market");
  views.push("napredak");
  return views;
}

export function resolveView(requested: string | null, available: TrainerView[]): TrainerView {
  const match = available.find((view) => view === requested);
  if (match) return match;
  return available.includes("sada") ? "sada" : available[0];
}
