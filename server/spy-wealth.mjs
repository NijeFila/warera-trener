const DEFAULT_BASE_URL = "https://spywarera.com";
const SERIES_KEYS = ["total", "money", "companies", "items", "equipments", "weapons"];
const PLAYER_ID_PATTERN = /^[a-f0-9]{24}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseInertiaPage(html) {
  const match = html.match(/<script\b[^>]*\bdata-page=["']app["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error("SpyWarEra page metadata is unavailable.");
  try {
    return JSON.parse(match[1]);
  } catch {
    throw new Error("SpyWarEra page metadata is invalid.");
  }
}

function validAmount(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1_000_000_000;
}

function normalizeSeries(payload) {
  const wealthSeries = payload?.props?.wealth_series;
  const labels = wealthSeries?.labels;
  const series = wealthSeries?.series;
  if (!Array.isArray(labels) || !series || labels.length === 0 || labels.length > 90) {
    throw new Error("SpyWarEra wealth series is invalid.");
  }
  if (!SERIES_KEYS.every((key) => Array.isArray(series[key]) && series[key].length === labels.length)) {
    throw new Error("SpyWarEra wealth series is invalid.");
  }

  return labels.map((date, index) => {
    if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
      throw new Error("SpyWarEra wealth series is invalid.");
    }
    const wealth = Object.fromEntries(SERIES_KEYS.map((key) => [key, series[key][index]]));
    if (!Object.values(wealth).every(validAmount)) {
      throw new Error("SpyWarEra wealth series is invalid.");
    }
    return {
      date,
      capturedAt: `${date}T12:00:00.000Z`,
      wealth,
      source: "spywarera",
    };
  });
}

export function mergeMissingSpySnapshots(currentSnapshots, spySnapshots, userId) {
  const occupiedDates = new Set(
    currentSnapshots.filter((snapshot) => snapshot.userId === userId).map((snapshot) => snapshot.date),
  );
  const additions = spySnapshots
    .filter((snapshot) => !occupiedDates.has(snapshot.date))
    .map((snapshot) => ({ ...snapshot, userId }));
  return [...currentSnapshots, ...additions].sort((left, right) => {
    const userCompare = String(left.userId).localeCompare(String(right.userId));
    return userCompare || String(left.date).localeCompare(String(right.date));
  });
}

export function createSpyWealthClient({
  fetchImpl = fetch,
  baseUrl = DEFAULT_BASE_URL,
  cacheTtlMs = 15 * 60 * 1000,
  now = Date.now,
} = {}) {
  const cache = new Map();

  async function fetchHistory(userId) {
    if (!PLAYER_ID_PATTERN.test(userId)) throw new Error("Invalid SpyWarEra player ID.");
    const cached = cache.get(userId);
    if (cached && cached.expiresAt > now()) return cached.value;

    const playerUrl = new URL(`/players/${userId}`, baseUrl).toString();
    const initialResponse = await fetchImpl(playerUrl, {
      headers: { Accept: "text/html, application/xhtml+xml", "User-Agent": "WarEra-Trener/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!initialResponse.ok) throw new Error(`SpyWarEra profile returned ${initialResponse.status}.`);
    const page = parseInertiaPage(await initialResponse.text());
    if (page?.component !== "Players/Show" || typeof page.version !== "string" || !page.version) {
      throw new Error("SpyWarEra player page is invalid.");
    }

    const seriesResponse = await fetchImpl(playerUrl, {
      headers: {
        Accept: "text/html, application/xhtml+xml",
        "User-Agent": "WarEra-Trener/1.0",
        "X-Inertia": "true",
        "X-Inertia-Version": page.version,
        "X-Inertia-Partial-Component": "Players/Show",
        "X-Inertia-Partial-Data": "wealth_series",
        "X-Requested-With": "XMLHttpRequest",
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!seriesResponse.ok) throw new Error(`SpyWarEra wealth history returned ${seriesResponse.status}.`);
    const payload = await seriesResponse.json();
    if (payload?.component !== "Players/Show") throw new Error("SpyWarEra wealth response is invalid.");
    const value = normalizeSeries(payload);
    if (cache.size >= 500) cache.delete(cache.keys().next().value);
    cache.set(userId, { expiresAt: now() + cacheTtlMs, value });
    return value;
  }

  return { fetchHistory };
}
