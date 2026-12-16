import { useId } from "react";

export function InfoTooltip({ label, children }: { label: string; children: string }) {
  const id = useId();

  return (
    <span className="info-tooltip">
      <button
        type="button"
        className="info-tooltip-trigger"
        aria-label={`Objašnjenje: ${label}`}
        aria-describedby={id}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.currentTarget.blur();
        }}
      >
        i
      </button>
      <span className="info-tooltip-content" id={id} role="tooltip">
        {children}
      </span>
    </span>
  );
}
