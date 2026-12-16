import { wareraGet } from "./client";

export type RawTradingOrder = {
  _id?: string;
  user?: string;
  itemCode?: string;
  quantity?: number;
  price?: number;
  offerAt?: string;
  type?: "buy" | "sell";
};

export type TradingOrderBook = {
  buyOrders: RawTradingOrder[];
  sellOrders: RawTradingOrder[];
};

export async function fetchTradingOrderBook(itemCode: string, signal?: AbortSignal) {
  return wareraGet<TradingOrderBook>("tradingOrder.getTopOrders", { itemCode, limit: 20 }, { signal });
}
