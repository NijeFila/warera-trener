const DEFAULT_BASE_URL = "https://api2.warera.io/trpc";
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const MAX_VALUE = 1_000_000_000_000_000;

function finiteNonNegative(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value < MAX_VALUE ? value : 0;
}

function normalizeWealth(wealth) {
  const normalized = {
    companies: finiteNonNegative(wealth?.companies),
    items: finiteNonNegative(wealth?.items),
    money: finiteNonNegative(wealth?.money),
    equipments: finiteNonNegative(wealth?.equipments),
    weapons: finiteNonNegative(wealth?.weapons),
    total: finiteNonNegative(wealth?.total),
  };
  if (normalized.total === 0) {
    normalized.total = normalized.companies + normalized.items + normalized.money + normalized.equipments + normalized.weapons;
  }
  return normalized;
}

function trimCache(cache) {
  while (cache.size > MAX_CACHE_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
}

export function createWarEraVerifier({ fetchImpl = fetch, baseUrl = DEFAULT_BASE_URL, now = () => new Date(), cacheTtlMs = DEFAULT_CACHE_TTL_MS, onRequest = null } = {}) {
  const profileCache = new Map();
  let pricesCache = null;

  async function fetchTrpc(procedure, input = {}) {
    const startedAt = Date.now();
    let status = 0;
    const url = new URL(`${baseUrl}/${procedure}`);
    url.searchParams.set("input", JSON.stringify(input));
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: "application/json", "User-Agent": "WarEra-Trener/1.0" },
        signal: AbortSignal.timeout(10_000),
      });
      status = response.status;
      if (!response.ok) {
        throw new Error(`WarEra verification failed with status ${response.status}.`);
      }
      const payload = await response.json();
      if (payload?.error || payload?.result?.data === undefined) {
        throw new Error(payload?.error?.message || "WarEra verification returned no data.");
      }
      return payload.result.data;
    } finally {
      onRequest?.({ procedure, status, durationMs: Date.now() - startedAt });
    }
  }

  async function fetchVerifiedProfile(userId) {
    const normalizedUserId = typeof userId === "string" ? userId.trim().slice(0, 80) : "";
    if (!normalizedUserId) {
      throw new Error("A valid WarEra user ID is required.");
    }
    const nowMs = now().getTime();
    const cached = profileCache.get(normalizedUserId);
    if (cached && cached.expiresAt > nowMs) {
      return cached.value;
    }

    const [user, companyList] = await Promise.all([
      fetchTrpc("user.getUserById", { userId: normalizedUserId }),
      fetchTrpc("company.getCompanies", { userId: normalizedUserId, perPage: 100 }),
    ]);
    if (!user || user._id !== normalizedUserId || typeof user.username !== "string" || !user.username.trim()) {
      throw new Error("WarEra returned a mismatched user record.");
    }
    const value = {
      userId: user._id,
      username: user.username.trim().slice(0, 80),
      level: finiteNonNegative(user.leveling?.level),
      companies: Array.isArray(companyList?.items) ? Math.min(companyList.items.length, 100) : 0,
      wealth: normalizeWealth(user.stats?.wealth),
      verifiedAt: now().toISOString(),
    };
    profileCache.set(normalizedUserId, { value, expiresAt: nowMs + cacheTtlMs });
    trimCache(profileCache);
    return value;
  }

  async function fetchVerifiedPrices() {
    const nowMs = now().getTime();
    if (pricesCache && pricesCache.expiresAt > nowMs) {
      return pricesCache.value;
    }
    const rawPrices = await fetchTrpc("itemTrading.getPrices", {});
    const prices = {};
    for (const [rawCode, rawValue] of Object.entries(rawPrices ?? {}).slice(0, 200)) {
      const code = rawCode.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
      if (code && typeof rawValue === "number" && Number.isFinite(rawValue) && rawValue > 0 && rawValue < 1_000_000_000) {
        prices[code] = rawValue;
      }
    }
    if (Object.keys(prices).length === 0) {
      throw new Error("WarEra returned no valid market prices.");
    }
    pricesCache = { value: prices, expiresAt: nowMs + cacheTtlMs };
    return prices;
  }

  return { fetchVerifiedPrices, fetchVerifiedProfile };
}
