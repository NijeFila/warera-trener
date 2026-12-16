import { isBeginnerPlanComplete } from "../../../domain/trainer/recommend";
import { buildFacts } from "./factsForMove";
import { FactRows } from "./FactRows";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile } from "../../../api/warera/types";

export function NextMoveCard({ profile, advice }: { profile: PlayerProfile; advice: TrainerAdvice }) {
  const planComplete = isBeginnerPlanComplete(profile);
  const facts = planComplete ? [] : buildFacts(profile, advice);

  return (
    <section className="next-move" data-next-move-card aria-labelledby="next-move-title">
      <p className="next-move-kicker">Moj predlog</p>
      <h2 id="next-move-title">{advice.headline}</h2>
      <p className="next-move-why">{advice.summary}</p>
      {planComplete
        ? <p className="next-move-done">Nema više obaveznih početničkih koraka. Dalje biraš sam.</p>
        : <FactRows facts={facts} />}
    </section>
  );
}
