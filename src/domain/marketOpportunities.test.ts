import { describe, expect, it } from "vitest";
import {
  calculateResourceFlip,
  calculateScrapOpportunity,
  scrapYieldForRarity,
  sellIntoBuyOrders,
} from "./marketOpportunities";

describe("market opportunities", () => {
  it("uses the dismantle yield for every equipment rarity", () => {
    expect([
      scrapYieldForRarity("common"),
      scrapYieldForRarity("uncommon"),
      scrapYieldForRarity("rare"),
      scrapYieldForRarity("epic"),
      scrapYieldForRarity("legendary"),
      scrapYieldForRarity("mythic"),
    ]).toEqual([6, 18, 54, 162, 486, 1458]);
  });

  it("sells through the highest buy orders first", () => {
    const fill = sellIntoBuyOrders(10, [
      { price: 0.2, quantity: 10 },
      { price: 0.22, quantity: 4 },
      { price: 0.21, quantity: 3 },
    ]);
    expect(fill.filledQuantity).toBe(10);
    expect(fill.grossProceeds).toBeCloseTo(2.11);
    expect(fill.complete).toBe(true);
  });

  it("does not charge the scrap seller the buyer's market fee", () => {
    const result = calculateScrapOpportunity({
      rarity: "rare",
      purchasePrice: 10,
      buyOrders: [{ price: 0.217, quantity: 1000 }],
    });

    expect(result.scrapYield).toBe(54);
    expect(result.breakEvenPrice).toBeCloseTo(11.718);
    expect(result.safeBuyPrice).toBeCloseTo(11.1321);
    expect(result.profit).toBeCloseTo(1.718);
    expect(result.roiPercent).toBeCloseTo(17.18);
  });

  it("does not call a partial order-book fill profitable", () => {
    const result = calculateScrapOpportunity({
      rarity: "mythic",
      purchasePrice: 100,
      buyOrders: [{ price: 0.217, quantity: 200 }],
    });

    expect(result.fill.complete).toBe(false);
    expect(result.breakEvenPrice).toBeNull();
    expect(result.profit).toBeNull();
  });

  it("adds the buyer's market fee to the acquisition cost", () => {
    const result = calculateResourceFlip({
      buyPrice: 0.081,
      sellPrice: 0.083,
      quantity: 6500,
      marketFeePercent: 2,
    });

    expect(result.investment).toBeCloseTo(537.03);
    expect(result.marketFee).toBeCloseTo(10.53);
    expect(result.netSale).toBeCloseTo(539.5);
    expect(result.profit).toBeCloseTo(2.47);
    expect(result.breakEvenSellPrice).toBeCloseTo(0.08262);
  });

  it("matches the steel flip example with a buyer-paid fee", () => {
    const result = calculateResourceFlip({
      buyPrice: 1.602,
      sellPrice: 1.613,
      quantity: 6500,
      marketFeePercent: 2,
    });

    expect(result.marketFee).toBeCloseTo(208.26);
    expect(result.investment).toBeCloseTo(10621.26);
    expect(result.netSale).toBeCloseTo(10484.5);
    expect(result.profit).toBeCloseTo(-136.76);
    expect(result.breakEvenSellPrice).toBeCloseTo(1.63404);
    expect(result.roiPercent).toBeCloseTo(-1.28761);
  });
});
