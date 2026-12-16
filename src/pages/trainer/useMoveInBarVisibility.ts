import { useEffect, useState } from "react";
import type { TrainerAdvice } from "../../domain/trainer/recommend";
import type { TrainerView } from "../../domain/trainer/views";

// Reports whether the next-move card (data-next-move-card) has scrolled out of view, so the
// sticky header can show the move inline. Re-attaches when the view or advice changes, since
// either can remount the card.
export function useMoveInBarVisibility(activeView: TrainerView, advice: TrainerAdvice | null) {
  const [moveInBar, setMoveInBar] = useState(false);
  useEffect(() => {
    const card = document.querySelector("[data-next-move-card]");
    if (!card) {
      setMoveInBar(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setMoveInBar(!entry.isIntersecting), { threshold: 0 });
    observer.observe(card);
    return () => observer.disconnect();
  }, [activeView, advice]);

  return moveInBar;
}
