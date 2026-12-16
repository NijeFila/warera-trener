// One checklist per local calendar day, stored as `warera-trener-workspace-<userId>-checklist-<date>`.
// src/lib/trainerBackup.ts validates that shape; readTrainerLocal drops keys it does not recognise.
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function checklistStorageKey(userId: string, date = new Date()): string {
  return `warera-trener-workspace-${userId}-checklist-${localDateKey(date)}`;
}

export function toggleChecklistId(completed: string[], id: string): string[] {
  return completed.includes(id) ? completed.filter((item) => item !== id) : [...completed, id];
}
