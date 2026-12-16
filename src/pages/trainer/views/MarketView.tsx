import { MarketWatchCard } from "../cards/MarketWatchCard";
import { MarketOpportunities } from "../../../shared/MarketOpportunities";
import type { TrainerAdvice } from "../../../domain/trainer/recommend";
import type { PlayerProfile, PriceMap } from "../../../api/warera/types";

export function MarketView({
  profile,
  advice,
  prices,
}: {
  profile: PlayerProfile;
  advice: TrainerAdvice;
  prices: PriceMap;
}) {
  const shortfall = advice.nextInvestment?.moneyShortfall ?? null;

  return (
    <div className="trainer-stack">
      {shortfall && shortfall > 0 ? (
        <p className="trainer-warning" role="status">
          Novac ti sada treba za sledeći potez. Fali ti {Math.round(shortfall).toLocaleString("sr-RS")} G, pa preprodaju uzmi samo ako ti ne odvlači taj novac.
        </p>
      ) : null}
      <section className="trainer-card" aria-labelledby="market-title">
        <h3 id="market-title">Prilike na tržištu</h3>
        <MarketOpportunities profile={profile} prices={prices} />
      </section>
      <MarketWatchCard profile={profile} prices={prices} nextCompanyType={advice.nextCompanyType} />
    </div>
  );
}
