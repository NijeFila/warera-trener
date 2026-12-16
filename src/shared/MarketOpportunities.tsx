import { useEffect, useMemo, useRef, useState } from "react";
import { useTradingOrderBookQuery } from "../api/warera/queries";
import type { RawTradingOrder } from "../api/warera/orders";
import type { PlayerProfile, PriceMap } from "../api/warera/types";
import {
  EQUIPMENT_RARITIES,
  calculateResourceFlip,
  calculateScrapOpportunity,
  type EquipmentRarity,
  type MarketOrder,
} from "../domain/marketOpportunities";
import { trackEvent } from "../lib/analytics";
import { itemImageUrl, itemLabel, useItemImageFallback } from "./format";

type MarketMode = "scrap" | "resources";

const RESOURCE_CODES = [
  "iron",
  "steel",
  "concrete",
  "limestone",
  "lead",
  "lightAmmo",
  "ammo",
  "heavyAmmo",
  "grain",
  "bread",
  "livestock",
  "steak",
  "fish",
  "cookedFish",
  "petroleum",
  "oil",
  "wood",
  "paper",
  "coca",
  "cocain",
] as const;

const RARITY_COPY: Record<EquipmentRarity, { label: string; color: string }> = {
  common: { label: "Siva", color: "gray" },
  uncommon: { label: "Zelena", color: "green" },
  rare: { label: "Plava", color: "blue" },
  epic: { label: "Ljubičasta", color: "purple" },
  legendary: { label: "Zlatna", color: "gold" },
  mythic: { label: "Crvena", color: "red" },
};

function parseNumber(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function formatGold(value: number | null, maximumFractionDigits = 3) {
  if (value === null || !Number.isFinite(value)) return "n/a";
  return `${value.toLocaleString("sr-Latn-RS", {
    minimumFractionDigits: value > 0 && value < 1 ? Math.min(3, maximumFractionDigits) : 0,
    maximumFractionDigits,
  })} G`;
}

function formatUnits(value: number) {
  return value.toLocaleString("sr-Latn-RS", { maximumFractionDigits: 0 });
}

function formatMarketInput(value: number) {
  return value.toFixed(3).replace(/\.?0+$/, "");
}

function normalizedOrders(orders: RawTradingOrder[] | undefined): MarketOrder[] {
  return (orders ?? [])
    .filter((order): order is RawTradingOrder & { price: number; quantity: number } =>
      typeof order.price === "number" &&
      order.price > 0 &&
      typeof order.quantity === "number" &&
      order.quantity > 0,
    )
    .map((order) => ({ price: order.price, quantity: order.quantity }));
}

function bestBuyOrder(orders: RawTradingOrder[] | undefined) {
  return [...(orders ?? [])]
    .filter((order) => typeof order.price === "number" && order.price > 0)
    .sort((left, right) => (right.price ?? 0) - (left.price ?? 0))[0] ?? null;
}

function bestSellOrder(orders: RawTradingOrder[] | undefined) {
  return [...(orders ?? [])]
    .filter((order) => typeof order.price === "number" && order.price > 0)
    .sort((left, right) => (left.price ?? 0) - (right.price ?? 0))[0] ?? null;
}

function latestOrderTime(orders: RawTradingOrder[] | undefined) {
  const latest = [...(orders ?? [])]
    .map((order) => order.offerAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  if (!latest) return null;
  return new Intl.DateTimeFormat("sr-Latn-RS", { hour: "2-digit", minute: "2-digit" }).format(new Date(latest));
}

function Metric({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "positive" | "negative" | "warning";
}) {
  return (
    <div className={`market-metric${tone ? ` market-metric-${tone}` : ""}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {note ? <small>{note}</small> : null}
    </div>
  );
}

export function MarketOpportunities({
  profile,
  prices,
}: {
  profile: PlayerProfile;
  prices: PriceMap;
}) {
  const [mode, setMode] = useState<MarketMode>("scrap");
  const [rarity, setRarity] = useState<EquipmentRarity>("rare");
  const [itemPriceInput, setItemPriceInput] = useState("");
  const [safetyMargin, setSafetyMargin] = useState(5);
  const [marketFeeInput, setMarketFeeInput] = useState(String(profile.marketTaxPercent ?? 2));
  const [resourceCode, setResourceCode] = useState<string>("iron");
  const [resourceBuyInput, setResourceBuyInput] = useState("");
  const [resourceSellInput, setResourceSellInput] = useState("");
  const [resourceQuantityInput, setResourceQuantityInput] = useState("6500");
  const [copyStatus, setCopyStatus] = useState("");
  const autoFilledResource = useRef<string | null>(null);

  const scrapOrdersQuery = useTradingOrderBookQuery("scraps", true);
  const resourceOrdersQuery = useTradingOrderBookQuery(resourceCode, mode === "resources");
  const feePercent = parseNumber(marketFeeInput) ?? 0;
  const itemPrice = parseNumber(itemPriceInput);

  const scrapBuyOrders = useMemo(
    () => normalizedOrders(scrapOrdersQuery.data?.buyOrders),
    [scrapOrdersQuery.data?.buyOrders],
  );
  const scrapUsesEstimate = scrapBuyOrders.length === 0 && (prices.scraps ?? 0) > 0;
  const effectiveScrapOrders = scrapUsesEstimate
    ? [{ price: prices.scraps, quantity: Number.MAX_SAFE_INTEGER }]
    : scrapBuyOrders;
  const scrapResult = calculateScrapOpportunity({
    rarity,
    purchasePrice: itemPrice,
    buyOrders: effectiveScrapOrders,
    safetyMarginPercent: safetyMargin,
  });

  const topResourceBuy = bestBuyOrder(resourceOrdersQuery.data?.buyOrders);
  const topResourceSell = bestSellOrder(resourceOrdersQuery.data?.sellOrders);
  const resourceBuyPrice = parseNumber(resourceBuyInput);
  const resourceSellPrice = parseNumber(resourceSellInput);
  const resourceQuantity = parseNumber(resourceQuantityInput);
  const resourceResult =
    resourceBuyPrice !== null && resourceSellPrice !== null && resourceQuantity !== null
      ? calculateResourceFlip({
          buyPrice: resourceBuyPrice,
          sellPrice: resourceSellPrice,
          quantity: resourceQuantity,
          marketFeePercent: feePercent,
        })
      : null;

  useEffect(() => {
    autoFilledResource.current = null;
    setResourceBuyInput("");
    setResourceSellInput("");
    setCopyStatus("");
  }, [resourceCode]);

  useEffect(() => {
    if (mode !== "resources" || autoFilledResource.current === resourceCode) return;
    const buy = topResourceBuy?.price ?? prices[resourceCode];
    const sell = topResourceSell?.price ?? prices[resourceCode];
    if (!(buy > 0) || !(sell > 0)) return;
    setResourceBuyInput(formatMarketInput(buy));
    setResourceSellInput(formatMarketInput(sell));
    autoFilledResource.current = resourceCode;
  }, [mode, prices, resourceCode, topResourceBuy?.price, topResourceSell?.price]);

  function changeMode(nextMode: MarketMode) {
    setMode(nextMode);
    setCopyStatus("");
    trackEvent("Market prilike prikaz", { props: { mode: nextMode } });
  }

  async function copyCalculation() {
    const text =
      mode === "scrap"
        ? [
            `Scrap računica: ${RARITY_COPY[rarity].label.toLowerCase()} oprema`,
            `Item: ${itemPrice === null ? "cena nije uneta" : formatGold(itemPrice)}`,
            `Dobija se: ${formatUnits(scrapResult.scrapYield)} scrap-a`,
            `Nulta cena: ${formatGold(scrapResult.breakEvenPrice)}`,
            `Sigurna kupovina (${safetyMargin}% rezerve): ${formatGold(scrapResult.safeBuyPrice)}`,
            scrapResult.profit === null ? null : `Procena zarade: ${formatGold(scrapResult.profit)}`,
          ]
        : [
            `Preprodaja: ${itemLabel(resourceCode)}`,
            `Kupovina sa fee-em: ${formatGold(resourceResult?.investment ?? null)}`,
            `Prihod od prodaje: ${formatGold(resourceResult?.netSale ?? null)}`,
            `Profit po obrtu: ${formatGold(resourceResult?.profit ?? null)}`,
          ];

    try {
      await navigator.clipboard.writeText(text.filter(Boolean).join("\n"));
      setCopyStatus("Računica je kopirana.");
      trackEvent("Kopirana market racunica", { props: { mode } });
    } catch {
      setCopyStatus("Kopiranje nije uspelo. Obeleži brojke i kopiraj ih ručno.");
    }
  }

  const scrapStatus = (() => {
    if (scrapOrdersQuery.isLoading && !scrapUsesEstimate) {
      return { tone: "loading", title: "Čitam scrap ordere", body: "Brojke će se pojaviti čim stignu trenutne ponude." };
    }
    if (scrapOrdersQuery.isError && !scrapUsesEstimate) {
      return {
        tone: "warning",
        title: "Scrap cena trenutno nije dostupna",
        body: "Nemoj da kupuješ napamet. Probaj ponovo kada se market podaci učitaju.",
      };
    }
    if (!scrapResult.fill.complete) {
      return {
        tone: "warning",
        title: "Nema dovoljno kupaca za sav scrap",
        body: `Vidljivi buy orderi pokrivaju ${formatUnits(scrapResult.fill.filledQuantity)} od ${formatUnits(scrapResult.scrapYield)} scrap-a. Sačekaj dublji market pre kupovine.`,
      };
    }
    if (itemPrice === null) {
      return {
        tone: "neutral",
        title: "Koliko smeš da platiš?",
        body: `Za sigurniju računicu ostani ispod ${formatGold(scrapResult.safeBuyPrice)}.`,
      };
    }
    if ((scrapResult.profit ?? 0) < 0) {
      return {
        tone: "negative",
        title: "Ovaj item je preskup za scrap",
        body: `Posle prodaje scrap-a bio bi u minusu ${formatGold(Math.abs(scrapResult.profit ?? 0))}.`,
      };
    }
    if (scrapResult.safeBuyPrice !== null && itemPrice > scrapResult.safeBuyPrice) {
      return {
        tone: "warning",
        title: "Računica je tesna",
        body: `I dalje si u plusu, ali ostaje samo ${formatGold(scrapResult.profit)}. Jedna promena cene može da pojede razliku.`,
      };
    }
    return {
      tone: "positive",
      title: "Ima prostora za zaradu",
      body: `Ako odmah prodaš scrap po vidljivim buy orderima, ostaje ti oko ${formatGold(scrapResult.profit)}.`,
    };
  })();

  const resourceStatus = (() => {
    if (resourceOrdersQuery.isLoading) {
      return { tone: "loading", title: "Čitam ordere", body: "Učitaću trenutnu kupovnu i prodajnu stranu marketa." };
    }
    if (resourceOrdersQuery.isError) {
      return {
        tone: "warning",
        title: "Orderi trenutno nisu dostupni",
        body: "Možeš da uneseš cene ručno, ali proveri market pre nego što uložiš keš.",
      };
    }
    if (!resourceResult || resourceQuantity === 0) {
      return { tone: "neutral", title: "Unesi ceo obrt", body: "Treba mi kupovna cena, prodajna cena i količina." };
    }
    if (resourceResult.profit <= 0) {
      return {
        tone: "negative",
        title: "Fee pojede ovu razliku",
        body: `Posle kupovine sa fee-em ostao bi u minusu ${formatGold(Math.abs(resourceResult.profit))}.`,
      };
    }
    if ((resourceResult.roiPercent ?? 0) < 1) {
      return {
        tone: "warning",
        title: "Marža je vrlo tanka",
        body: `${formatGold(resourceResult.profit)} po obrtu može da nestane čim neko spusti prodajnu cenu.`,
      };
    }
    return {
      tone: "positive",
      title: "Obrt ima prostora",
      body: `Ako se oba ordera popune po unetim cenama, ostaje ${formatGold(resourceResult.profit)}.`,
    };
  })();

  const activeStatus = mode === "scrap" ? scrapStatus : resourceStatus;
  const resourceCapitalShortfall =
    resourceResult && resourceResult.investment > profile.money ? resourceResult.investment - profile.money : 0;

  return (
    <section className="market-opportunities" id="market-prilike" aria-labelledby="market-opportunities-title">
      <header className="market-opportunities-head">
        <div>
          <span className="market-optional-label">Opciono</span>
          <h3 id="market-opportunities-title">Market prilike</h3>
          <p>Možeš da zaradiš i mimo firmi, ali nemoj da zaključaš novac koji čuvaš za sledeće ulaganje.</p>
        </div>
        <div className="market-capital-note">
          <span>Raspoloživ keš</span>
          <strong>{formatGold(profile.money, 2)}</strong>
          <small>Firma i automatizacija i dalje imaju prednost.</small>
        </div>
      </header>

      <div className="market-mode-tabs" role="group" aria-label="Način preprodaje">
        <button
          type="button"
          aria-pressed={mode === "scrap"}
          className={mode === "scrap" ? "active" : ""}
          onClick={() => changeMode("scrap")}
        >
          <span>Oprema u scrap</span>
          <small>Kupi ispod stvarne scrap vrednosti</small>
        </button>
        <button
          type="button"
          aria-pressed={mode === "resources"}
          className={mode === "resources" ? "active" : ""}
          onClick={() => changeMode("resources")}
        >
          <span>Preprodaja resursa</span>
          <small>Zarada na maloj razlici i većem obrtu</small>
        </button>
      </div>

      <div className="market-workspace">
        <div className="market-calculator">
          {mode === "scrap" ? (
            <>
              <fieldset className="rarity-picker">
                <legend>Koje je boje oprema?</legend>
                <div>
                  {EQUIPMENT_RARITIES.map((value) => (
                    <label key={value} className={rarity === value ? "selected" : ""}>
                      <input
                        type="radio"
                        name="market-rarity"
                        value={value}
                        checked={rarity === value}
                        onChange={() => {
                          setRarity(value);
                          setCopyStatus("");
                        }}
                      />
                      <i className={`rarity-dot rarity-${RARITY_COPY[value].color}`} aria-hidden="true" />
                      <span>{RARITY_COPY[value].label}</span>
                      <small>{formatUnits(calculateScrapOpportunity({
                        rarity: value,
                        purchasePrice: null,
                        buyOrders: effectiveScrapOrders,
                        safetyMarginPercent: safetyMargin,
                      }).scrapYield)} scrap-a</small>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="market-form-grid">
                <label className="market-field">
                  <span>Koliko košta item?</span>
                  <div><input type="number" min="0" step="0.001" inputMode="decimal" value={itemPriceInput} onChange={(event) => setItemPriceInput(event.target.value)} placeholder="Na primer 10,50" /><b>G</b></div>
                  <small>Unesi cenu koju vidiš na equipment marketu.</small>
                </label>
                <label className="market-field">
                  <span>Rezerva za promenu cene</span>
                  <div><input type="number" min="0" max="25" step="1" inputMode="numeric" value={safetyMargin} onChange={(event) => setSafetyMargin(Math.min(25, Math.max(0, Number(event.target.value) || 0)))} /><b>%</b></div>
                  <small>Pet odsto je dobar početak za novog igrača.</small>
                </label>
              </div>

              <div className={`market-result market-result-${activeStatus.tone}`} role="status" aria-live="polite">
                <span>{activeStatus.title}</span>
                {itemPrice !== null && scrapResult.profit !== null ? (
                  <strong>{scrapResult.profit >= 0 ? "+" : "−"}{formatGold(Math.abs(scrapResult.profit))}</strong>
                ) : (
                  <strong>{formatGold(scrapResult.safeBuyPrice)}</strong>
                )}
                <p>{activeStatus.body}</p>
              </div>

              <dl className="market-metrics">
                <Metric label="Cena za sigurnu kupovinu" value={formatGold(scrapResult.safeBuyPrice)} note={`${safetyMargin}% ispod nulte cene`} tone="positive" />
                <Metric label="Nulta cena" value={formatGold(scrapResult.breakEvenPrice)} note="Koliko dobijaš za scrap" />
                <Metric label="Dobijaš" value={`${formatUnits(scrapResult.scrapYield)} scrap-a`} note="Za izabranu boju" />
                <Metric label="Povrat na kupovinu" value={scrapResult.roiPercent === null ? "Unesi cenu" : `${scrapResult.roiPercent.toLocaleString("sr-Latn-RS", { maximumFractionDigits: 1 })}%`} tone={scrapResult.roiPercent === null ? undefined : scrapResult.roiPercent >= 0 ? "positive" : "negative"} />
              </dl>
            </>
          ) : (
            <>
              <div className="resource-choice">
                <label className="market-field">
                  <span>Koji resurs pratiš?</span>
                  <select value={resourceCode} onChange={(event) => setResourceCode(event.target.value)}>
                    {RESOURCE_CODES.filter((code) => (prices[code] ?? 0) > 0).map((code) => (
                      <option key={code} value={code}>{itemLabel(code)}</option>
                    ))}
                  </select>
                </label>
                <div className="resource-identity">
                  <img src={itemImageUrl(resourceCode)} alt="" width="48" height="48" onError={useItemImageFallback} />
                  <span><strong>{itemLabel(resourceCode)}</strong><small>Računica za jedan pun obrt</small></span>
                </div>
              </div>

              <div className="resource-form-grid">
                <label className="market-field">
                  <span>Tvoj buy order</span>
                  <div><input type="number" min="0" step="0.001" inputMode="decimal" value={resourceBuyInput} onChange={(event) => setResourceBuyInput(event.target.value)} /><b>G</b></div>
                  <small>Trenutni najbolji buy: {formatGold(topResourceBuy?.price ?? null)}</small>
                </label>
                <label className="market-field">
                  <span>Tvoj sell order</span>
                  <div><input type="number" min="0" step="0.001" inputMode="decimal" value={resourceSellInput} onChange={(event) => setResourceSellInput(event.target.value)} /><b>G</b></div>
                  <small>Trenutni najniži sell: {formatGold(topResourceSell?.price ?? null)}</small>
                </label>
                <label className="market-field">
                  <span>Količina</span>
                  <div><input type="number" min="0" step="1" inputMode="numeric" value={resourceQuantityInput} onChange={(event) => setResourceQuantityInput(event.target.value)} /><b>kom</b></div>
                  <small>Veći obrt traži više keša i više vremena.</small>
                </label>
              </div>

              <div className={`market-result market-result-${activeStatus.tone}`} role="status" aria-live="polite">
                <span>{activeStatus.title}</span>
                <strong>
                  {activeStatus.tone === "loading"
                    ? "Proveravam"
                    : resourceResult
                      ? `${resourceResult.profit >= 0 ? "+" : "−"}${formatGold(Math.abs(resourceResult.profit))}`
                      : "Unesi cene"}
                </strong>
                <p>{activeStatus.body}</p>
              </div>

              <dl className="market-metrics">
                <Metric label="Potreban kapital" value={formatGold(resourceResult?.investment ?? null)} note={resourceCapitalShortfall > 0 ? `Fali ti ${formatGold(resourceCapitalShortfall)}` : "Buy order i fee"} tone={resourceCapitalShortfall > 0 ? "warning" : undefined} />
                <Metric label="Prihod od prodaje" value={formatGold(resourceResult?.netSale ?? null)} note="Fee plaća kupac" />
                <Metric label="Nulta prodajna cena" value={formatGold(resourceResult?.breakEvenSellPrice ?? null)} note="Ispod ove cene gubiš" />
                <Metric
                  label="Povrat po obrtu"
                  value={resourceResult?.roiPercent === null || resourceResult?.roiPercent === undefined
                    ? "n/a"
                    : `${resourceResult.roiPercent < 0 ? "−" : ""}${Math.abs(resourceResult.roiPercent).toLocaleString("sr-Latn-RS", { maximumFractionDigits: 2 })}%`}
                  tone={resourceResult?.roiPercent === null || resourceResult?.roiPercent === undefined ? undefined : resourceResult.roiPercent >= 0 ? "positive" : "negative"}
                />
              </dl>
            </>
          )}

          <div className="market-calculator-actions">
            {mode === "resources" ? (
              <label className="market-fee-field">
                <span>Fee za kupca</span>
                <input type="number" min="0" max="100" step="0.1" inputMode="decimal" value={marketFeeInput} onChange={(event) => setMarketFeeInput(event.target.value)} />
                <b>%</b>
                <small>{profile.marketTaxPercent === null ? "Proveri procenat na marketu." : `Učitano za ${profile.countryName ?? "tvoju državu"}.`}</small>
              </label>
            ) : null}
            <button type="button" onClick={() => void copyCalculation()} disabled={mode === "resources" && !resourceResult}>Kopiraj računicu</button>
            <span role="status">{copyStatus}</span>
          </div>
        </div>

        <aside className="market-guide">
          <div>
            <span className="signal-label">{mode === "scrap" ? "Kako radi" : "Pre nego što postaviš order"}</span>
            <h4>{mode === "scrap" ? "Tri poteza, jedna računica" : "Mala razlika traži veliki obrt"}</h4>
          </div>
          {mode === "scrap" ? (
            <ol>
              <li><span>1</span><div><strong>Kupi jeftino</strong><p>Nađi armor ili oružje ispod cene za sigurnu kupovinu.</p></div></li>
              <li><span>2</span><div><strong>Pretvori ga u scrap</strong><p>Boja određuje koliko scrap-a dobijaš.</p></div></li>
              <li><span>3</span><div><strong>Prodaj scrap</strong><p>Fee plaća kupac. Ti dobijaš cenu iz buy ordera.</p></div></li>
            </ol>
          ) : (
            <ol>
              <li><span>1</span><div><strong>Postavi realan buy</strong><p>Najviši order pokazuje gde kupci trenutno čekaju.</p></div></li>
              <li><span>2</span><div><strong>Sačekaj da se napuni</strong><p>Order može da stoji. Za to vreme ti je keš zauzet.</p></div></li>
              <li><span>3</span><div><strong>Prodaj bez žurbe</strong><p>Ne spuštaj cenu ispod ukupnog troška kupovine sa fee-em.</p></div></li>
            </ol>
          )}
          <div className="market-order-strip">
            <div className="market-order-strip-head">
              <span>Podaci sa marketa</span>
              <button
                type="button"
                onClick={() => void (mode === "scrap" ? scrapOrdersQuery.refetch() : resourceOrdersQuery.refetch())}
                disabled={mode === "scrap" ? scrapOrdersQuery.isFetching : resourceOrdersQuery.isFetching}
              >
                {(mode === "scrap" ? scrapOrdersQuery.isFetching : resourceOrdersQuery.isFetching) ? "Osvežavam" : "Osveži ordere"}
              </button>
            </div>
            {mode === "scrap" ? (
              <>
                <strong>{formatGold(scrapResult.fill.averagePrice)} po scrap-u</strong>
                <small>
                  {scrapUsesEstimate
                    ? "Orderi trenutno nisu dostupni. Ovo je procena po poslednjoj ceni."
                    : `${formatUnits(scrapBuyOrders.reduce((sum, order) => sum + order.quantity, 0))} scrap-a čeka u vidljivim buy orderima.`}
                </small>
                {latestOrderTime(scrapOrdersQuery.data?.buyOrders) ? <small>Najnoviji vidljivi order: {latestOrderTime(scrapOrdersQuery.data?.buyOrders)}</small> : null}
              </>
            ) : resourceOrdersQuery.isError ? (
              <small>Orderi trenutno nisu dostupni. Unesi cene ručno ili probaj ponovo kasnije.</small>
            ) : (
              <>
                <strong>Buy {formatGold(topResourceBuy?.price ?? null)} · Sell {formatGold(topResourceSell?.price ?? null)}</strong>
                <small>Buy količina na vrhu: {formatUnits(topResourceBuy?.quantity ?? 0)}. Sell količina: {formatUnits(topResourceSell?.quantity ?? 0)}.</small>
              </>
            )}
          </div>
          <p className="market-risk-note"><strong>Čuvaj novac za firmu.</strong> Dobra računica ne vredi mnogo ako zbog nje odložiš sledeću automatizaciju.</p>
        </aside>
      </div>
    </section>
  );
}
