export type TrainerPanelState = "loading" | "error" | "not-found" | "view";

// Order matters: a failed support query while the profile is still loading must read as loading,
// and an error beats a missing profile, which is only trustworthy once every fetch has settled.
export function resolveTrainerPanelState({
  loading,
  hasError,
  profileMissing,
}: {
  loading: boolean;
  hasError: boolean;
  profileMissing: boolean;
}): TrainerPanelState {
  if (loading) return "loading";
  if (hasError) return "error";
  if (profileMissing) return "not-found";
  return "view";
}
