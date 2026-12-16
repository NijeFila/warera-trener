export const EQUIPMENT_RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;

export type EquipmentRarity = (typeof EQUIPMENT_RARITIES)[number];

export type MarketOrder = {
  price: number;
  quantity: number;
};

export type OrderFill = {
  requestedQuantity: number;
  filledQuantity: number;
  grossProceeds: number;
  averagePrice: number | null;
  complete: boolean;
};

export type ScrapOpportunity = {
  scrapYield: number;
  fill: OrderFill;
  netProceeds: number;
  breakEvenPrice: number | null;
  safeBuyPrice: number | null;
  profit: number | null;
  roiPercent: number | null;
};

export type ResourceFlip = {
  investment: number;
  grossSale: number;
  marketFee: number;
  netSale: number;
  profit: number;
  roiPercent: number | null;
  breakEvenSellPrice: number | null;
  profitPerUnit: number;
};

const SCRAP_BY_RARITY: Record<EquipmentRarity, number> = {
  common: 6,
  uncommon: 18,
  rare: 54,
  epic: 162,
  legendary: 486,
  mythic: 1458,
};

export function scrapYieldForRarity(rarity: EquipmentRarity) {
  return SCRAP_BY_RARITY[rarity];
}

export function clampMarketFee(percent: number) {
  if (!Number.isFinite(percent)) return 0;
  return Math.min(100, Math.max(0, percent));
}

export function sellIntoBuyOrders(quantity: number, orders: MarketOrder[]): OrderFill {
  const requestedQuantity = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  let remaining = requestedQuantity;
  let grossProceeds = 0;
  let filledQuantity = 0;

  const validOrders = orders
    .filter((order) => Number.isFinite(order.price) && order.price > 0 && Number.isFinite(order.quantity) && order.quantity > 0)
    .sort((left, right) => right.price - left.price);

  for (const order of validOrders) {
    if (remaining <= 0) break;
    const filled = Math.min(remaining, order.quantity);
    grossProceeds += filled * order.price;
    filledQuantity += filled;
    remaining -= filled;
  }

  return {
    requestedQuantity,
    filledQuantity,
    grossProceeds,
    averagePrice: filledQuantity > 0 ? grossProceeds / filledQuantity : null,
    complete: filledQuantity >= requestedQuantity && requestedQuantity > 0,
  };
}

export function calculateScrapOpportunity({
  rarity,
  purchasePrice,
  buyOrders,
  safetyMarginPercent = 5,
}: {
  rarity: EquipmentRarity;
  purchasePrice: number | null;
  buyOrders: MarketOrder[];
  safetyMarginPercent?: number;
}): ScrapOpportunity {
  const scrapYield = scrapYieldForRarity(rarity);
  const fill = sellIntoBuyOrders(scrapYield, buyOrders);
  const netProceeds = fill.grossProceeds;
  const breakEvenPrice = fill.complete ? netProceeds : null;
  const safetyRate = Math.min(100, Math.max(0, safetyMarginPercent)) / 100;
  const safeBuyPrice = breakEvenPrice === null ? null : breakEvenPrice * (1 - safetyRate);
  const normalizedPurchasePrice =
    purchasePrice !== null && Number.isFinite(purchasePrice) && purchasePrice >= 0 ? purchasePrice : null;
  const profit = fill.complete && normalizedPurchasePrice !== null ? netProceeds - normalizedPurchasePrice : null;
  const roiPercent =
    profit !== null && normalizedPurchasePrice !== null && normalizedPurchasePrice > 0
      ? (profit / normalizedPurchasePrice) * 100
      : null;

  return {
    scrapYield,
    fill,
    netProceeds,
    breakEvenPrice,
    safeBuyPrice,
    profit,
    roiPercent,
  };
}

export function calculateResourceFlip({
  buyPrice,
  sellPrice,
  quantity,
  marketFeePercent,
}: {
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  marketFeePercent: number;
}): ResourceFlip {
  const safeBuyPrice = Number.isFinite(buyPrice) ? Math.max(0, buyPrice) : 0;
  const safeSellPrice = Number.isFinite(sellPrice) ? Math.max(0, sellPrice) : 0;
  const safeQuantity = Number.isFinite(quantity) ? Math.max(0, quantity) : 0;
  const feeRate = clampMarketFee(marketFeePercent) / 100;
  const purchaseSubtotal = safeBuyPrice * safeQuantity;
  const marketFee = purchaseSubtotal * feeRate;
  const investment = purchaseSubtotal + marketFee;
  const grossSale = safeSellPrice * safeQuantity;
  const netSale = grossSale;
  const profit = netSale - investment;

  return {
    investment,
    grossSale,
    marketFee,
    netSale,
    profit,
    roiPercent: investment > 0 ? (profit / investment) * 100 : null,
    breakEvenSellPrice: safeQuantity > 0 ? safeBuyPrice * (1 + feeRate) : null,
    profitPerUnit: safeQuantity > 0 ? profit / safeQuantity : 0,
  };
}
