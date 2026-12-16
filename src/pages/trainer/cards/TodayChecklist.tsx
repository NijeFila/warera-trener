import { useState } from "react";
import { checklistStorageKey, toggleChecklistId } from "./dailyChecklist";
import { readTrainerLocal } from "../../../lib/trainerBackup";
import type { ChecklistStep } from "../../../domain/trainer/recommend";

// Step labels double as ids: buildEarlyChecklist labels are unique within one profile.
export function TodayChecklist({ userId, steps }: { userId: string; steps: ChecklistStep[] }) {
  const storageKey = checklistStorageKey(userId);
  const [completed, setCompleted] = useState<string[]>(() => readTrainerLocal(window.localStorage, storageKey, []));

  function toggle(id: string) {
    const next = toggleChecklistId(completed, id);
    setCompleted(next);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  const doneCount = steps.filter((step) => completed.includes(step.label)).length;

  return (
    <section className="trainer-card" aria-labelledby="today-checklist-title">
      <h3 id="today-checklist-title">Današnji zadaci <span className="collapsible-count">· {doneCount}/{steps.length}</span></h3>
      <ul className="today-checklist">
        {steps.map((step) => (
          <li key={step.label}>
            <label className="today-checklist-item">
              <input type="checkbox" checked={completed.includes(step.label)} onChange={() => toggle(step.label)} />
              <span><strong>{step.label}</strong><small>{step.body}</small></span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
