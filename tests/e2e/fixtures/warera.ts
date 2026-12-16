import { readFileSync } from "node:fs";
import type { Page, Route } from "@playwright/test";

// A test can override a fixture with its own page.route registered after mockWarEra
// (Playwright tries the most recently registered handler first).
export function load(name: string) {
  return JSON.parse(readFileSync(new URL(`./warera/${name}.json`, import.meta.url), "utf8"));
}

const SINGLE = ["search.searchAnything", "user.getUserById", "gameConfig.getGameConfig",
  "gameConfig.getDates", "itemTrading.getPrices", "country.getAllCountries", "company.getCompanies",
  "gameStat.getPpMoneyValue", "managerOffer.getWageStats"];
const KEYED = ["company.getById", "region.getById", "country.getCountryById", "tradingOrder.getTopOrders", "employee.getCompanyRoster"];
const KEY_FIELD: Record<string, string> = {
  "company.getById": "companyId",
  "employee.getCompanyRoster": "companyId",
  "region.getById": "regionId",
  "country.getCountryById": "countryId",
  "tradingOrder.getTopOrders": "itemCode",
};

async function json(route: Route, body: unknown) {
  await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
}

// Captured "*RegenAt" timestamps are in the past; shift each to its next occurrence at the same time of day.
function normalizeDates(payload: unknown) {
  const data = (payload as { result?: { data?: Record<string, unknown> } })?.result?.data;
  if (!data) return payload;
  const now = Date.now();
  for (const key of Object.keys(data)) {
    if (!key.endsWith("RegenAt")) continue;
    const raw = data[key];
    if (typeof raw !== "string") continue;
    const original = new Date(raw);
    if (Number.isNaN(original.getTime())) continue;
    const next = new Date(original);
    while (next.getTime() <= now) next.setUTCDate(next.getUTCDate() + 1);
    data[key] = next.toISOString();
  }
  return payload;
}

async function fail(route: Route, procedure: string, input: string | null) {
  const message = `mockWarEra: no fixture for WarEra procedure "${procedure}" (input: ${input ?? "none"})`;
  console.error(message);
  await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { message } }) });
}

export async function mockWarEra(page: Page) {
  await page.route("https://api2.warera.io/trpc/**", async (route) => {
    const url = new URL(route.request().url());
    const procedure = url.pathname.replace("/trpc/", "");
    const input = url.searchParams.get("input");
    const parsed = input ? JSON.parse(input) : {};

    if (SINGLE.includes(procedure)) {
      const payload = load(procedure);
      return json(route, procedure === "gameConfig.getDates" ? normalizeDates(payload) : payload);
    }
    if (KEYED.includes(procedure)) {
      const table = load(procedure);
      const value = table[parsed[KEY_FIELD[procedure]]];
      if (value) return json(route, value);
    }
    // Unknown procedures return 500 so a missing fixture cannot pass silently.
    return fail(route, procedure, input);
  });

  // Four days, the minimum for the wealth trend to render.
  const wealthHistory = [
    {
      date: "2026-08-25",
      capturedAt: "2026-08-25T08:00:00.000Z",
      wealth: { companies: 12200, items: 6400, money: 2100, equipments: 2600, weapons: 1450, total: 24750 },
      source: "local",
    },
    {
      date: "2026-08-26",
      capturedAt: "2026-08-26T08:00:00.000Z",
      wealth: { companies: 12600, items: 6550, money: 2250, equipments: 2650, weapons: 1480, total: 25530 },
      source: "local",
    },
    {
      date: "2026-08-27",
      capturedAt: "2026-08-27T08:00:00.000Z",
      wealth: { companies: 13000, items: 6700, money: 2400, equipments: 2700, weapons: 1500, total: 26300 },
      source: "local",
    },
    {
      date: "2026-08-28",
      capturedAt: "2026-08-28T08:00:00.000Z",
      wealth: { companies: 13832.312, items: 6779.481, money: 2504.533, equipments: 2713.37, weapons: 1503.332, total: 27333.028 },
      source: "local",
    },
  ];
  await page.route("**/api/wealth-history**", (route) => json(route, { history: wealthHistory }));
  await page.route("**/api/wealth-snapshot", (route) => json(route, { ok: true, history: [] }));
  await page.route("**/api/market-history**", (route) => json(route, {}));
  await page.route("**/api/image**", (route) => route.fulfill({ status: 204, body: "" }));
}
