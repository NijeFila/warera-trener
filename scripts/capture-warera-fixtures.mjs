// Captures live WarEra responses into tests/e2e/fixtures/warera/.
// Usage: node scripts/capture-warera-fixtures.mjs <username>
// Set WARERA_API_KEY to also capture employee rosters, which need a key.
import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://api2.warera.io/trpc";
const OUT = new URL("../tests/e2e/fixtures/warera/", import.meta.url);
const username = process.argv[2];
const apiKey = process.env.WARERA_API_KEY?.trim();
if (!username) throw new Error("Usage: node scripts/capture-warera-fixtures.mjs <username>");

async function get(procedure, input, { withKey = false } = {}) {
  const url = new URL(`${BASE}/${procedure}`);
  if (input) url.searchParams.set("input", JSON.stringify(input));
  const headers = { Accept: "application/json", ...(withKey && apiKey ? { "x-api-key": apiKey } : {}) };
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${procedure} -> ${response.status}`);
  // Stay well under the anonymous limit of 100 requests a minute.
  await new Promise((resolve) => setTimeout(resolve, 700));
  return response.json();
}

async function save(name, payload) {
  await writeFile(new URL(`${name}.json`, OUT), `${JSON.stringify(payload, null, 2)}\n`);
  console.log("saved", name);
}

await mkdir(OUT, { recursive: true });

const search = await get("search.searchAnything", { searchText: username });
await save("search.searchAnything", search);

const userId = search.result.data.userIds[0];
await save("user.getUserById", await get("user.getUserById", { userId }));
await save("gameConfig.getGameConfig", await get("gameConfig.getGameConfig"));
await save("gameConfig.getDates", await get("gameConfig.getDates"));
await save("itemTrading.getPrices", await get("itemTrading.getPrices"));
await save("country.getAllCountries", await get("country.getAllCountries"));

const companyList = await get("company.getCompanies", { userId, perPage: 100 });
await save("company.getCompanies", companyList);

const companyIds = (companyList.result.data.items ?? []).map((item) => (typeof item === "string" ? item : item._id));
const companies = {};
const regions = {};
const countries = {};
const rosters = {};
for (const companyId of companyIds) {
  const company = await get("company.getById", { companyId });
  companies[companyId] = company;
  if (apiKey) rosters[companyId] = await get("employee.getCompanyRoster", { companyId }, { withKey: true });
  const regionId = company.result.data.region;
  if (regionId && !regions[regionId]) {
    const region = await get("region.getById", { regionId });
    regions[regionId] = region;
    const countryId = region.result.data.country;
    if (countryId && !countries[countryId]) countries[countryId] = await get("country.getCountryById", { countryId });
  }
}
await save("company.getById", companies);
await save("region.getById", regions);
await save("country.getCountryById", countries);
if (apiKey) await save("employee.getCompanyRoster", rosters);

await save("gameStat.getPpMoneyValue", await get("gameStat.getPpMoneyValue"));
await save("managerOffer.getWageStats", await get("managerOffer.getWageStats", {}));

// The market view always loads scraps, and iron is its default resource.
const tradingOrders = {};
for (const itemCode of ["scraps", "iron"]) {
  tradingOrders[itemCode] = await get("tradingOrder.getTopOrders", { itemCode, limit: 20 });
}
await save("tradingOrder.getTopOrders", tradingOrders);
