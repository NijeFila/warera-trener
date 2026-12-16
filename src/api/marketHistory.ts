import type { PriceMap } from "./warera/types";

export type MarketSnapshot = {
  date: string;
  capturedAt: string;
  prices: PriceMap;
};

type MarketHistoryResponse = {
  history: MarketSnapshot[];
};

export async function fetchMarketHistory(itemCodes: string[]) {
  const items = [...new Set(itemCodes.filter(Boolean))].slice(0, 12).join(",");
  const response = await fetch(`/api/market-history${items ? `?items=${encodeURIComponent(items)}` : ""}`);
  if (!response.ok) {
    throw new Error("Istorija cena trenutno nije dostupna.");
  }
  return ((await response.json()) as MarketHistoryResponse).history;
}

export async function recordMarketSnapshot() {
  const response = await fetch("/api/market-history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!response.ok) {
    throw new Error("Današnje cene nisu sačuvane.");
  }
  return ((await response.json()) as MarketHistoryResponse & { ok: boolean }).history;
}
