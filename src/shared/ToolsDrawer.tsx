import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useDatesQuery } from "../api/warera/queries";
import { requestNotificationPermissionIfUndecided, showBrowserNotification } from "../lib/browserNotify";
import { readOwnProfile } from "../lib/ownProfile";
import { createTrainerBackup, parseTrainerBackup, readTrainerLocal } from "../lib/trainerBackup";
import { formatReminderDateTime, remindersStorageKey, upsertReminder } from "../pages/trainer/reminders";
import type { Reminder } from "../pages/trainer/reminders";

// Account-level tools, not tied to one profile. Reminders are stored per profile (see reminders.ts),
// keyed by the profile the visitor pinned as their own; reminders created from the trainer views
// land in the same key.
type SavedProfile = { userId: string; username: string };
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const SAVED_PROFILES_KEY = "warera-trener-saved-profiles";

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function ToolsDrawer({ onClose, triggerRef }: { onClose: () => void; triggerRef: RefObject<HTMLButtonElement | null> }) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const ownProfile = useMemo(() => readOwnProfile(window.localStorage), []);
  const remindersKey = ownProfile ? remindersStorageKey(ownProfile.userId) : null;
  const datesQuery = useDatesQuery();

  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>(() => readTrainerLocal(window.localStorage, SAVED_PROFILES_KEY, []));
  const [reminders, setReminders] = useState<Reminder[]>(() => (remindersKey ? readTrainerLocal(window.localStorage, remindersKey, []) : []));
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [backupStatus, setBackupStatus] = useState("");

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    return () => {
      if (dialog?.open) dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      (triggerRef.current ?? previouslyFocused)?.focus();
    };
    // Runs once: opens the modal and traps focus on mount, restores focus on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function captureInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
  }, []);

  useEffect(() => {
    if (!remindersKey) return;
    const timers = reminders.map((reminder) => {
      const delay = new Date(reminder.dueAt).getTime() - Date.now();
      if (delay <= 0 || delay > 24 * 60 * 60 * 1_000) return null;
      return window.setTimeout(() => {
        void showBrowserNotification("WarEra Trener", reminder.label);
        const next = reminders.filter((item) => item.id !== reminder.id);
        setReminders(next);
        window.localStorage.setItem(remindersKey, JSON.stringify(next));
      }, delay);
    });
    return () => timers.forEach((timer) => timer !== null && window.clearTimeout(timer));
  }, [reminders, remindersKey]);

  function removeSavedProfile(userId: string) {
    const next = savedProfiles.filter((saved) => saved.userId !== userId);
    window.localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
    setSavedProfiles(next);
  }

  function addReminder(id: string, label: string, dueAt: string) {
    if (!remindersKey) return;
    const next = upsertReminder(reminders, { id, label, dueAt });
    setReminders(next);
    window.localStorage.setItem(remindersKey, JSON.stringify(next));
    requestNotificationPermissionIfUndecided();
  }

  function deleteReminder(id: string) {
    if (!remindersKey) return;
    const next = reminders.filter((item) => item.id !== id);
    setReminders(next);
    window.localStorage.setItem(remindersKey, JSON.stringify(next));
  }

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstallPrompt(null);
  }

  function exportData() {
    const data = createTrainerBackup(window.localStorage);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `warera-trener-${localDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupStatus("Kopija je sačuvana.");
  }

  async function importData(file: File | undefined) {
    if (!file) return;
    try {
      const entries = parseTrainerBackup(await file.text());
      for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, JSON.stringify(value));
      setBackupStatus("Kopija je učitana. Osveži stranu da vidiš podatke.");
    } catch {
      setBackupStatus("Ovaj fajl nije kopija WarEra Trenera.");
    }
  }

  const dates = datesQuery.data;

  return (
    <dialog
      className="feedback-modal tools-drawer"
      ref={dialogRef}
      aria-labelledby="tools-drawer-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="feedback-header">
        <div>
          <p className="panel-kicker">Lično</p>
          <h2 id="tools-drawer-title">Moje stvari</h2>
        </div>
        <button type="button" className="feedback-close" onClick={onClose} ref={closeButtonRef} aria-label="Zatvori">
          ×
        </button>
      </div>

      <section className="tools-drawer-section">
        <h3>Sačuvani profili</h3>
        {savedProfiles.length ? (
          <nav className="saved-profile-list" aria-label="Sačuvani profili">
            <ul>
              {savedProfiles.map((saved) => (
                <li key={saved.userId}>
                  <a href={`/${encodeURIComponent(saved.username)}`}>{saved.username}</a>
                  <button type="button" onClick={() => removeSavedProfile(saved.userId)} aria-label={`Ukloni profil ${saved.username}`}>
                    Ukloni
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <p className="tools-drawer-empty">Još nema sačuvanih profila.</p>
        )}
      </section>

      <section className="tools-drawer-section reminder-center">
        <h3>Podsetnici</h3>
        {!ownProfile ? (
          <p className="tools-drawer-empty">Obeleži svoj profil kao „moj nalog" na svojoj profil stranici da bi čuvao podsetnike ovde.</p>
        ) : (
          <>
            <p>Podsetiću te samo na ono što izabereš. Ako zatvoriš browser, obaveštenje zavisi od njegovih dozvola.</p>
            {dates ? (
              <>
                <button type="button" onClick={() => addReminder("daily-missions", "Dnevne misije su spremne.", dates.dailyMissionRegenAt)}>
                  Dnevne misije · {formatReminderDateTime(dates.dailyMissionRegenAt)}
                </button>
                <button type="button" onClick={() => addReminder("weekly-missions", "Nedeljne misije su spremne.", dates.weeklyMissionRegenAt)}>
                  Nedeljne misije · {formatReminderDateTime(dates.weeklyMissionRegenAt)}
                </button>
                {dates.monthlyMissionRegenAt ? (
                  <button
                    type="button"
                    onClick={() => addReminder("monthly-missions", "Mesečne misije se resetuju. Završi ih pre nego što nestanu.", dates.monthlyMissionRegenAt!)}
                  >
                    Mesečne misije · {formatReminderDateTime(dates.monthlyMissionRegenAt)}
                  </button>
                ) : null}
              </>
            ) : null}
            <button
              type="button"
              onClick={() => addReminder("energy-check", "Proveri energiju. Ako je puna, iskoristi rad pre nego što izgubiš novu obnovu.", new Date(Date.now() + 2 * 60 * 60 * 1_000).toISOString())}
            >
              Proveri energiju za 2 sata
            </button>
            {installPrompt ? (
              <button type="button" className="install-button" onClick={() => void installApp()}>
                Instaliraj trenera na uređaj
              </button>
            ) : (
              <small>Možeš da dodaš trenera na početni ekran iz menija browsera.</small>
            )}
            {reminders.length ? (
              <ul>
                {reminders.map((reminder) => (
                  <li key={reminder.id}>
                    <span>{reminder.label}</span>
                    <button type="button" onClick={() => deleteReminder(reminder.id)}>Obriši</button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>

      <details className="backup-tools tools-drawer-section" open>
        <summary>Sačuvaj ili prenesi moje podatke</summary>
        <p>Ciljevi, beleške i lekcije su samo u ovom browseru. Možeš da ih sačuvaš u fajl.</p>
        <div>
          <button type="button" onClick={exportData}>Napravi kopiju podataka</button>
          <button type="button" onClick={() => importRef.current?.click()}>Učitaj kopiju</button>
        </div>
        <input ref={importRef} type="file" accept="application/json" hidden onChange={(event) => void importData(event.target.files?.[0])} />
        <span role="status">{backupStatus}</span>
      </details>
    </dialog>
  );
}
