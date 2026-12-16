import { useRef } from "react";
import type { KeyboardEvent } from "react";
import { TRAINER_VIEW_LABELS } from "../../domain/trainer/views";
import type { TrainerView } from "../../domain/trainer/views";

export function TrainerViewNav({
  views,
  active,
  onSelect,
}: {
  views: TrainerView[];
  active: TrainerView;
  onSelect: (view: TrainerView) => void;
}) {
  const refs = useRef<Partial<Record<TrainerView, HTMLButtonElement | null>>>({});

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, view: TrainerView) {
    const index = views.indexOf(view);
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % views.length;
    if (event.key === "ArrowLeft") next = (index - 1 + views.length) % views.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = views.length - 1;
    if (next === null) return;
    event.preventDefault();
    refs.current[views[next]]?.focus();
  }

  return (
    <div className="trainer-view-nav" role="tablist" aria-label="Delovi trenera">
      {views.map((view) => (
        <button
          key={view}
          ref={(element) => { refs.current[view] = element; }}
          type="button"
          role="tab"
          id={`trainer-tab-${view}`}
          aria-controls={view === active ? `trainer-panel-${view}` : undefined}
          aria-selected={view === active}
          tabIndex={view === active ? 0 : -1}
          className={`trainer-view-tab${view === active ? " is-active" : ""}`}
          onClick={() => onSelect(view)}
          onKeyDown={(event) => handleKeyDown(event, view)}
        >
          {TRAINER_VIEW_LABELS[view]}
        </button>
      ))}
    </div>
  );
}
