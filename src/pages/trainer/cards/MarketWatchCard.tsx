import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { recordMarketSnapshot } from "../../../api/marketHistory";
import { useMarketHistoryQuery } from "../../../api/warera/queries";
import { requestNotificationPermissionIfUndecided, showBrowserNotification } from "../../../lib/browserNotify";
import { readTrainerLocal } from "../../../lib/trainerBackup";
import { itemLabel } from "../../../shared/format";
import { localDateKey } from "./dailyChecklist";
import {
  MAX_WATCHED_ITEMS,
  marketChangePercent,
  parsePriceTarget,
  pricesBelowTarget,
  setPriceTarget,
  suggestedWatchItems,
  toggleWatchedItem,
} from "./marketWatch";
import type { PlayerProfile, PriceMap } from "../../../api/warera/types";

// Key suffixes are whitelisted in src/lib/trainerBackup.ts; readTrainerLocal drops unrecognised keys.
function watchStorageKey(userId: string) {
  return `warera-trener-workspace-${userId}-market-items`;
}

function targetsStorageKey(userId: string) {
  return `warera-trener-workspace-${userId}-market-targets`;
}

function alertsStorageKey(userId: string) {
  return `warera-trener-workspace-${userId}-market-alerts-${localDateKey()}`;
}

export function MarketWatchCard({
  profile,
  prices,
  nextCompanyType,
}: {
  profile: PlayerProfile;
  prices: PriceMap;
  nextCompanyType: string;
}) {
  const queryClient = useQueryClient();
  const watchKey = watchStorageKey(profile.userId);
  const targetsKey = targetsStorageKey(profile.userId);
  const suggestions = useMemo(
    () => suggestedWatchItems(nextCompanyType, profile.companies.map((company) => company.itemCode), Object.keys(prices)),
    [nextCompanyType, prices, profile.companies],
  );

  const [watched, setWatched] = useState<string[]>(() => readTrainerLocal(window.localStorage, watchKey, suggestions.slice(0, 3)));
  const [targets, setTargets] = useState<Record<string, number>>(() => readTrainerLocal(window.localStorage, targetsKey, {}));
  const [targetStatus, setTargetStatus] = useState("");
  const historyQuery = useMarketHistoryQuery(watched);

  useEffect(() => {
    recordMarketSnapshot()
      .then(() => queryClient.invalidateQueries({ queryKey: ["market-history"] }))
      .catch(() => undefined);
  }, [profile.userId, queryClient]);

  useEffect(() => {
    const key = alertsStorageKey(profile.userId);
    const alreadyNotified = readTrainerLocal<string[]>(window.localStorage, key, []);
    const due = pricesBelowTarget(targets, prices, alreadyNotified);
    if (due.length === 0) return;
    for (const code of due) {
      const price = prices[code];
      void showBrowserNotification("Povoljna cena", `${itemLabel(code)} je ${price.toLocaleString("sr-RS", { maximumFractionDigits: 2 })} G. To je ispod tvoje izabrane cene.`);
    }
    window.localStorage.setItem(key, JSON.stringify([...alreadyNotified, ...due]));
  }, [prices, profile.userId, targets]);

  function toggle(code: string) {
    const next = toggleWatchedItem(watched, code);
    setWatched(next);
    window.localStorage.setItem(watchKey, JSON.stringify(next));
  }

  function saveTarget(code: string, value: string) {
    const target = parsePriceTarget(value);
    const next = setPriceTarget(targets, code, target);
    setTargets(next);
    window.localStorage.setItem(targetsKey, JSON.stringify(next));
    if (target !== null) requestNotificationPermissionIfUndecided();
    setTargetStatus(
      target !== null
        ? `Javiću ti kada ${itemLabel(code)} bude ${target.toLocaleString("sr-RS")} G ili jeftiniji.`
        : `Izabrana cena za ${itemLabel(code)} je obrisana.`,
    );
  }

  return (
    <section className="trainer-card" aria-labelledby="market-watch-title">
      <h3 id="market-watch-title">Prati važne cene</h3>
      <p>Prati do {MAX_WATCHED_ITEMS} resursa. Javiću ti promenu cene u poslednjih 90 dana i kad cena padne na tvoj izabrani prag.</p>
      <div className="watch-options">
        {suggestions.map((code) => (
          <label key={code}>
            <input
              type="checkbox"
              checked={watched.includes(code)}
              onChange={() => toggle(code)}
              disabled={!watched.includes(code) && watched.length >= MAX_WATCHED_ITEMS}
            />
            {itemLabel(code)}
          </label>
        ))}
      </div>
      {watched.length === 0 ? <p>Izaberi bar jedan resurs da ga pratim.</p> : null}
      <ul className="market-watch-list">
        {watched.map((code) => {
          const change = marketChangePercent(historyQuery.data ?? [], code);
          const price = prices[code];
          return (
            <li key={code}>
              <strong>{itemLabel(code)}</strong>
              <span>{typeof price === "number" ? `${price.toLocaleString("sr-RS", { maximumFractionDigits: 2 })} G` : "nepoznato"}</span>
              <small>
                {change === null
                  ? "Nema još dovoljno zapisa za promenu cene."
                  : `${change > 0 ? "Skuplje" : "Jeftinije"} ${Math.abs(change).toFixed(1)}% u poslednjih 90 dana.`}
              </small>
              <label className="price-target-control">
                <span>Javi kada cena padne na</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={targets[code] || ""}
                  placeholder="Na primer 1,20"
                  aria-label={`Izabrana cena za ${itemLabel(code)}`}
                  onBlur={(event) => saveTarget(code, event.target.value)}
                />
                <b>G</b>
              </label>
            </li>
          );
        })}
      </ul>
      {historyQuery.isError ? <p className="inline-error">Istorija nije dostupna. Današnja cena je i dalje prikazana.</p> : null}
      {targetStatus ? <p role="status">{targetStatus}</p> : null}
    </section>
  );
}
