import { useState } from "react";
import { readTrainerLocal } from "../../../lib/trainerBackup";
import { CollapsibleSection } from "../CollapsibleSection";

type JournalEntry = { capturedAt: string; text: string };

function formatShortDate(value: string) {
  return new Date(value).toLocaleDateString("sr-RS", { day: "numeric", month: "short" });
}

export function JournalCard({ userId }: { userId: string }) {
  const journalKey = `warera-trener-workspace-${userId}-journal`;
  const [journal, setJournal] = useState<JournalEntry[]>(() => readTrainerLocal(window.localStorage, journalKey, []));
  const [journalText, setJournalText] = useState("");

  function saveJournalEntry() {
    const text = journalText.trim();
    if (!text) return;
    const next = [...journal, { capturedAt: new Date().toISOString(), text }].slice(-30);
    setJournal(next);
    window.localStorage.setItem(journalKey, JSON.stringify(next));
    setJournalText("");
  }

  return (
    <CollapsibleSection
      sectionId="journal"
      className="trainer-card"
      title={<><strong>Moje beleške</strong> {journal.length > 0 ? <span className="collapsible-count">· {journal.length}</span> : null}</>}
    >
      <p className="trainer-note">Privatno u ovom browseru.</p>
      <div className="journal-form">
        <label className="sr-only" htmlFor="journal-entry">Nova beleška</label>
        <input
          id="journal-entry"
          value={journalText}
          maxLength={180}
          onChange={(event) => setJournalText(event.target.value)}
          placeholder="Na primer: čuvam novac za drugu firmu"
        />
        <button type="button" className="secondary-button" onClick={saveJournalEntry}>Sačuvaj</button>
      </div>
      {journal.length === 0
        ? <p>Još nema beleški.</p>
        : (
          <ol className="journal-list">
            {[...journal].reverse().slice(0, 5).map((entry) => (
              <li key={entry.capturedAt}><span>{formatShortDate(entry.capturedAt)}</span><p>{entry.text}</p></li>
            ))}
          </ol>
        )}
    </CollapsibleSection>
  );
}
