import { useState } from "react";
import type { ReactNode } from "react";
import { readSectionOpen, writeSectionOpen } from "./collapsibleSectionStorage";

// Open by default; remembers the toggle per section id. Put any count in `title`, since that
// context belongs to the caller.
export function CollapsibleSection({
  sectionId,
  title,
  className,
  children,
}: {
  sectionId: string;
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => {
    try {
      return readSectionOpen(window.localStorage, sectionId);
    } catch {
      return true;
    }
  });

  return (
    <details
      className={`collapsible${className ? ` ${className}` : ""}`}
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        setOpen(next);
        try {
          writeSectionOpen(window.localStorage, sectionId, next);
        } catch {
          // Reading window.localStorage itself can throw when storage is blocked.
        }
      }}
    >
      <summary className="collapsible-summary">
        <span className="collapsible-summary-title">{title}</span>
        <span className="collapsible-chevron" aria-hidden="true" />
      </summary>
      <div className="collapsible-body">{children}</div>
    </details>
  );
}
