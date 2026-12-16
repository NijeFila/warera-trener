import { describe, expect, it, vi } from "vitest";
import { createSpyWealthClient, mergeMissingSpySnapshots } from "./spy-wealth.mjs";

const playerId = "696f63df2b85f46da385ad36";

function htmlPage(version = "current-version") {
  return `<script data-page="app" type="application/json">${JSON.stringify({
    component: "Players/Show",
    props: { player: { id: playerId } },
    version,
  })}</script>`;
}

function inertiaPage() {
  return {
    component: "Players/Show",
    props: {
      wealth_series: {
        labels: ["2026-08-09", "2026-08-10"],
        series: {
          total: [100, 125],
          money: [20, 25],
          companies: [50, 60],
          items: [15, 20],
          equipments: [10, 12],
          weapons: [5, 8],
        },
      },
    },
  };
}

describe("SpyWarEra wealth client", () => {
  it("discovers the current Inertia version and normalizes public wealth history", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(htmlPage(), { headers: { "Content-Type": "text/html" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify(inertiaPage()), { headers: { "Content-Type": "application/json" } }));
    const client = createSpyWealthClient({ fetchImpl, cacheTtlMs: 0 });

    await expect(client.fetchHistory(playerId)).resolves.toEqual([
      expect.objectContaining({ date: "2026-08-09", source: "spywarera", wealth: { total: 100, money: 20, companies: 50, items: 15, equipments: 10, weapons: 5 } }),
      expect.objectContaining({ date: "2026-08-10", source: "spywarera", wealth: { total: 125, money: 25, companies: 60, items: 20, equipments: 12, weapons: 8 } }),
    ]);
    expect(fetchImpl).toHaveBeenNthCalledWith(2, `https://spywarera.com/players/${playerId}`, expect.objectContaining({
      headers: expect.objectContaining({
        "X-Inertia": "true",
        "X-Inertia-Version": "current-version",
        "X-Inertia-Partial-Data": "wealth_series",
      }),
    }));
  });

  it("rejects invalid player IDs before making a request", async () => {
    const fetchImpl = vi.fn();
    const client = createSpyWealthClient({ fetchImpl });
    await expect(client.fetchHistory("../economy")).rejects.toThrow("player ID");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects malformed series instead of persisting partial data", async () => {
    const page = inertiaPage();
    page.props.wealth_series.series.money = [20];
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(htmlPage()))
      .mockResolvedValueOnce(new Response(JSON.stringify(page)));
    const client = createSpyWealthClient({ fetchImpl, cacheTtlMs: 0 });
    await expect(client.fetchHistory(playerId)).rejects.toThrow("wealth series");
  });

  it("fills missing dates while preserving locally verified records", () => {
    const local = [{ userId: playerId, date: "2026-08-10", source: "local", wealth: { total: 130 } }];
    const spy = [
      { date: "2026-08-09", source: "spywarera", wealth: { total: 100 } },
      { date: "2026-08-10", source: "spywarera", wealth: { total: 125 } },
    ];
    expect(mergeMissingSpySnapshots(local, spy, playerId)).toEqual([
      expect.objectContaining({ userId: playerId, date: "2026-08-09", wealth: { total: 100 } }),
      expect.objectContaining({ userId: playerId, date: "2026-08-10", wealth: { total: 130 } }),
    ]);
  });
});
