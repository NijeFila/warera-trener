import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useNavigate } from "../../../lib/router";

// Shown once; dismissing or following it hides it for good.
const GUIDE_SEEN_STORAGE_KEY = "warera-trener-guide-seen-v1";

function hasSeenGuide(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_STORAGE_KEY) === "true";
  } catch {
    return true;
  }
}

function markGuideSeen(): void {
  try {
    window.localStorage.setItem(GUIDE_SEEN_STORAGE_KEY, "true");
  } catch {
    // A blocked write only means the nudge shows again.
  }
}

export function GuideNudge() {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() => hasSeenGuide());

  if (dismissed) return null;

  function openGuide() {
    markGuideSeen();
    setDismissed(true);
    trackEvent("Otvoren prirucnik", { props: { source: "sada-nudge" } });
    navigate("/vodic");
  }

  function dismiss() {
    markGuideSeen();
    setDismissed(true);
  }

  return (
    <section className="trainer-card guide-nudge" aria-label="Predlog priručnika">
      <div className="guide-nudge-copy">
        <span className="guide-nudge-label">Prvi put ovde?</span>
        <strong>Priručnik objašnjava kako trener radi</strong>
        <p>Kratak vodič kroz analizu profila, ekonomiju i planiranje poteza.</p>
      </div>
      <div className="guide-nudge-actions">
        <button type="button" className="secondary-button" onClick={openGuide}>
          Otvori priručnik
        </button>
        <button type="button" className="ghost-button" onClick={dismiss}>
          Kasnije
        </button>
      </div>
    </section>
  );
}
