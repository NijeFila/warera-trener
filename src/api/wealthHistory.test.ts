import { describe, expect, it } from "vitest";
import { mergeWealthHistory } from "./wealthHistory";
import type { WealthSnapshot } from "./wealthHistory";

function point(date: string, total: number, source: WealthSnapshot["source"]): WealthSnapshot {
  return {
    date,
    capturedAt: `${date}T12:00:00.000Z`,
    source,
    wealth: { total, money: total, companies: 0, items: 0, equipments: 0, weapons: 0 },
  };
}

describe("mergeWealthHistory", () => {
  it("keeps backfilled dates when the verified snapshot request finishes later", () => {
    expect(mergeWealthHistory(
      [point("2026-08-09", 100, "spywarera"), point("2026-08-10", 125, "spywarera")],
      [point("2026-08-10", 130, "local")],
    )).toEqual([
      expect.objectContaining({ date: "2026-08-09", source: "spywarera" }),
      expect.objectContaining({ date: "2026-08-10", source: "local", wealth: expect.objectContaining({ total: 130 }) }),
    ]);
  });
});
