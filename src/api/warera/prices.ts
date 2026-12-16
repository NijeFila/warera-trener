import { wareraGet } from "./client";
import type { PriceMap } from "./types";

export async function fetchPrices(signal?: AbortSignal) {
  return wareraGet<PriceMap>("itemTrading.getPrices", {}, { signal });
}
