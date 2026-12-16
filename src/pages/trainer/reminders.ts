import { readTrainerLocal } from "../../lib/trainerBackup";
import { requestNotificationPermissionIfUndecided } from "../../lib/browserNotify";

// Profile-scoped reminders need data the header's ToolsDrawer does not have, so the trainer views
// create them. They land in the per-profile key ToolsDrawer reads and fires from, which keeps the
// drawer the single place reminders are listed.
export type Reminder = { id: string; label: string; dueAt: string };

export function remindersStorageKey(userId: string): string {
  return `warera-trener-workspace-${userId}-reminders`;
}

export function upsertReminder(existing: Reminder[], reminder: Reminder): Reminder[] {
  return [...existing.filter((item) => item.id !== reminder.id), reminder];
}

export function addProfileReminder(storage: Storage, userId: string, reminder: Reminder): Reminder[] {
  const key = remindersStorageKey(userId);
  const next = upsertReminder(readTrainerLocal<Reminder[]>(storage, key, []), reminder);
  storage.setItem(key, JSON.stringify(next));
  requestNotificationPermissionIfUndecided();
  return next;
}

export function formatReminderDateTime(value: string): string {
  return new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
