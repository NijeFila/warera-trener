import { describe, expect, it, vi } from "vitest";
import { createWarEraVerifier } from "./warera-verifier.mjs";

function trpc(data) {
  return new Response(JSON.stringify({ result: { data } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("authoritative WarEra verification", () => {
  it("derives wealth and company count from WarEra instead of the submitted body", async () => {
    const fetchImpl = vi.fn(async (url) => {
      const procedure = new URL(url).pathname.split("/").at(-1);
      if (procedure === "user.getUserById") {
        return trpc({
          _id: "user-1",
          username: "Fila",
          leveling: { level: 14 },
          stats: { wealth: { companies: 10, items: 20, money: 30, equipments: 40, weapons: 50, total: 150 } },
        });
      }
      if (procedure === "company.getCompanies") {
        return trpc({ items: [{ _id: "c1" }, { _id: "c2" }] });
      }
      throw new Error(`Unexpected procedure: ${procedure}`);
    });
    const verifier = createWarEraVerifier({ fetchImpl, now: () => new Date("2026-08-11T12:00:00.000Z") });

    await expect(verifier.fetchVerifiedProfile("user-1")).resolves.toEqual({
      userId: "user-1",
      username: "Fila",
      level: 14,
      companies: 2,
      wealth: { companies: 10, items: 20, money: 30, equipments: 40, weapons: 50, total: 150 },
      verifiedAt: "2026-08-11T12:00:00.000Z",
    });
    await verifier.fetchVerifiedProfile("user-1");

    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("fetches and filters authoritative market prices", async () => {
    const fetchImpl = vi.fn(async () => trpc({ concrete: 12.5, steel: 42, negative: -1, huge: 1_000_000_000, text: "no" }));
    const verifier = createWarEraVerifier({ fetchImpl });

    await expect(verifier.fetchVerifiedPrices()).resolves.toEqual({ concrete: 12.5, steel: 42 });
  });
});
