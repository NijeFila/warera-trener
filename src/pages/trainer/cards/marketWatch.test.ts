import { describe, expect, it } from "vitest";
import {
  MAX_WATCHED_ITEMS,
  marketChangePercent,
  parsePriceTarget,
  pricesBelowTarget,
  setPriceTarget,
  suggestedWatchItems,
  toggleWatchedItem,
} from "./marketWatch";

describe("suggestedWatchItems", () => {
  const knownItemCodes = ["limestone", "concrete", "steel", "wood", "iron", "a", "b", "c", "d", "e", "f"];

  it("always leads with the core resources and dedupes company items", () => {
    expect(suggestedWatchItems("steel", ["steel", "wood"], knownItemCodes)).toEqual(["limestone", "concrete", "steel", "wood"]);
  });

  it("caps the suggestion list at six items", () => {
    const codes = suggestedWatchItems("iron", ["a", "b", "c", "d", "e", "f"], knownItemCodes);
    expect(codes).toHaveLength(6);
  });

  it("drops a suggestion that has no real price, such as advice.nextCompanyType's late-game display label", () => {
    expect(suggestedWatchItems("čelik ili beton", ["steel"], knownItemCodes)).toEqual(["limestone", "concrete", "steel"]);
  });
});

describe("toggleWatchedItem", () => {
  it("adds an unwatched item", () => {
    expect(toggleWatchedItem(["steel"], "wood")).toEqual(["steel", "wood"]);
  });

  it("removes an already watched item", () => {
    expect(toggleWatchedItem(["steel", "wood"], "steel")).toEqual(["wood"]);
  });

  it("keeps only the most recent items once the cap is exceeded", () => {
    const watched = ["a", "b", "c", "d"];
    expect(watched).toHaveLength(MAX_WATCHED_ITEMS);
    expect(toggleWatchedItem(watched, "e")).toEqual(["b", "c", "d", "e"]);
  });
});

describe("marketChangePercent", () => {
  it("returns null with fewer than two recorded prices", () => {
    expect(marketChangePercent([{ date: "d", capturedAt: "d", prices: { steel: 2 } }], "steel")).toBeNull();
  });

  it("compares the first to the last recorded price", () => {
    const history = [
      { date: "d1", capturedAt: "d1", prices: { steel: 2 } },
      { date: "d2", capturedAt: "d2", prices: { steel: 2.5 } },
      { date: "d3", capturedAt: "d3", prices: { steel: 3 } },
    ];
    expect(marketChangePercent(history, "steel")).toBeCloseTo(50);
  });

  it("ignores missing or non-positive entries for the item", () => {
    const history = [
      { date: "d1", capturedAt: "d1", prices: { steel: 0 } },
      { date: "d2", capturedAt: "d2", prices: { steel: 0 } },
      { date: "d3", capturedAt: "d3", prices: { steel: 4 } },
    ];
    expect(marketChangePercent(history, "steel")).toBeNull();
  });
});

describe("parsePriceTarget", () => {
  it("accepts a comma decimal", () => {
    expect(parsePriceTarget("1,25")).toBe(1.25);
  });

  it("rejects zero, negative and non-numeric input", () => {
    expect(parsePriceTarget("0")).toBeNull();
    expect(parsePriceTarget("-3")).toBeNull();
    expect(parsePriceTarget("abc")).toBeNull();
    expect(parsePriceTarget("")).toBeNull();
  });
});

describe("setPriceTarget", () => {
  it("adds a target for an item", () => {
    expect(setPriceTarget({}, "steel", 1.2)).toEqual({ steel: 1.2 });
  });

  it("deletes the target when given null", () => {
    expect(setPriceTarget({ steel: 1.2, wood: 0.5 }, "steel", null)).toEqual({ wood: 0.5 });
  });
});

describe("pricesBelowTarget", () => {
  it("flags an item whose price fell to or below its target", () => {
    expect(pricesBelowTarget({ steel: 2 }, { steel: 1.5 }, [])).toEqual(["steel"]);
  });

  it("does not re-flag an item already notified today", () => {
    expect(pricesBelowTarget({ steel: 2 }, { steel: 1.5 }, ["steel"])).toEqual([]);
  });

  it("ignores an item still above its target", () => {
    expect(pricesBelowTarget({ steel: 2 }, { steel: 2.5 }, [])).toEqual([]);
  });
});
