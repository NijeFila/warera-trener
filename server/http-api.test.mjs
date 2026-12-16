import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let appServer;
let upstreamServer;
let appOrigin;
let upstreamOrigin;
let dataDirectory;

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

function close(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

beforeAll(async () => {
  const { createServer } = await import("node:http");
  dataDirectory = await mkdtemp(join(tmpdir(), "warera-http-api-"));
  upstreamServer = createServer((req, res) => {
    const procedure = new URL(req.url, "http://upstream.test").pathname.split("/").at(-1);
    const data = procedure === "user.getUserById"
      ? { _id: "verified-user", username: "Verified", leveling: { level: 12 }, stats: { wealth: { money: 90, total: 90 } } }
      : procedure === "company.getCompanies"
        ? { items: [{ _id: "c1" }, { _id: "c2" }] }
        : procedure === "itemTrading.getPrices"
          ? { concrete: 15, steel: 40 }
          : null;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ result: { data } }));
  });
  upstreamOrigin = await listen(upstreamServer);
  process.env.TRAINER_DATA_DIR = dataDirectory;
  process.env.WARERA_API_BASE_URL = `${upstreamOrigin}/trpc`;
  process.env.ADMIN_STATS_TOKEN = "existing-test-token";
  const { createTrainerServer } = await import("../server.mjs");
  appServer = createTrainerServer();
  appOrigin = await listen(appServer);
});

afterAll(async () => {
  await Promise.all([appServer ? close(appServer) : Promise.resolve(), upstreamServer ? close(upstreamServer) : Promise.resolve()]);
  await rm(dataDirectory, { recursive: true, force: true });
  delete process.env.TRAINER_DATA_DIR;
  delete process.env.WARERA_API_BASE_URL;
  delete process.env.ADMIN_STATS_TOKEN;
});

describe("production HTTP API", () => {
  it("reports health without exposing configuration", async () => {
    const response = await fetch(`${appOrigin}/healthz`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(expect.objectContaining({ ok: true }));
  });

  it("persists authoritative wealth and market data instead of submitted values", async () => {
    const headerlessResponse = await fetch(`${appOrigin}/api/wealth-snapshot`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "verified-user" }),
    });
    expect(headerlessResponse.status).toBe(403);

    const wealthResponse = await fetch(`${appOrigin}/api/wealth-snapshot`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: appOrigin },
      body: JSON.stringify({ userId: "verified-user", username: "Forged", wealth: { total: 999999 } }),
    });
    expect(wealthResponse.status).toBe(200);
    expect((await wealthResponse.json()).history.at(-1).wealth.total).toBe(90);

    const marketResponse = await fetch(`${appOrigin}/api/market-history`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: appOrigin },
      body: JSON.stringify({ prices: { concrete: 999999 } }),
    });
    expect(marketResponse.status).toBe(200);
    expect((await marketResponse.json()).history.at(-1).prices).toEqual({ concrete: 15, steel: 40 });
  });

  it("rejects query-string admin auth and returns no-store data for Bearer auth", async () => {
    expect((await fetch(`${appOrigin}/api/profile-views?token=existing-test-token`)).status).toBe(403);
    const response = await fetch(`${appOrigin}/api/profile-views`, { headers: { Authorization: "Bearer existing-test-token" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      views: [expect.objectContaining({ userId: "verified-user", username: "Verified", companies: 2 })],
    });
  });
});
