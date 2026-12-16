type SchedulerStorage = Pick<Storage, "getItem" | "setItem">;
type SchedulerLockManager = Pick<LockManager, "request">;

type SchedulerOptions = {
  spacingMs: number;
  namespace?: string;
  windowMs?: number;
  maxRequests?: number;
  now?: () => number;
  sleep?: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
  storage?: SchedulerStorage | null;
  lockManager?: SchedulerLockManager | null;
};

const NEXT_REQUEST_KEY = "warera-trener-request-next-at";
const COOLDOWN_KEY = "warera-trener-request-cooldown-until";
const RECENT_REQUESTS_KEY = "warera-trener-request-starts";
const LOCK_NAME = "warera-trener-api-budget";

function abortError() {
  return new DOMException("The request was canceled.", "AbortError");
}

function defaultSleep(milliseconds: number, signal?: AbortSignal) {
  if (signal?.aborted) return Promise.reject(abortError());
  return new Promise<void>((resolve, reject) => {
    const finish = () => {
      signal?.removeEventListener("abort", handleAbort);
      resolve();
    };
    const timer = window.setTimeout(finish, milliseconds);
    const handleAbort = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", handleAbort);
      reject(abortError());
    };
    signal?.addEventListener("abort", handleAbort, { once: true });
  });
}

function storedNumber(storage: SchedulerStorage | null, key: string) {
  if (!storage) return 0;
  try {
    const value = Number(storage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function storeNumber(storage: SchedulerStorage | null, key: string, value: number) {
  if (!storage) return;
  try {
    storage.setItem(key, String(value));
  } catch {
    // The in-memory queue still enforces the budget when storage is unavailable.
  }
}

function storedStarts(storage: SchedulerStorage | null, fallback: number[], key = RECENT_REQUESTS_KEY) {
  if (!storage) return fallback;
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is number => typeof item === "number" && Number.isFinite(item) && item >= 0) : [];
  } catch {
    return [];
  }
}

function storeStarts(storage: SchedulerStorage | null, starts: number[], key = RECENT_REQUESTS_KEY) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(starts));
  } catch {
    // The in-memory history still enforces the budget in this tab.
  }
}

export function createRequestScheduler({
  spacingMs,
  namespace = "",
  windowMs = 60_000,
  maxRequests = 100,
  now = Date.now,
  sleep = defaultSleep,
  storage = typeof window !== "undefined" ? window.localStorage : null,
  lockManager = typeof navigator !== "undefined" && "locks" in navigator ? navigator.locks : null,
}: SchedulerOptions) {
  const keySuffix = namespace ? `-${namespace}` : "";
  const nextRequestKey = `${NEXT_REQUEST_KEY}${keySuffix}`;
  const cooldownKey = `${COOLDOWN_KEY}${keySuffix}`;
  const recentRequestsKey = `${RECENT_REQUESTS_KEY}${keySuffix}`;
  const lockName = `${LOCK_NAME}${keySuffix}`;
  let queue = Promise.resolve();
  let lastStartedAt = Number.NEGATIVE_INFINITY;
  let cooldownUntil = 0;
  let recentStarts: number[] = [];

  async function reserveAndWait(signal?: AbortSignal) {
    if (signal?.aborted) throw abortError();
    while (true) {
      const currentTime = now();
      cooldownUntil = Math.max(cooldownUntil, storedNumber(storage, cooldownKey));
      recentStarts = storedStarts(storage, recentStarts, recentRequestsKey)
        .filter((startedAt) => startedAt > currentTime - windowMs)
        .sort((left, right) => left - right);
      const budgetAvailableAt = recentStarts.length >= maxRequests
        ? recentStarts[recentStarts.length - maxRequests] + windowMs
        : currentTime;
      const target = Math.max(currentTime, lastStartedAt + spacingMs, storedNumber(storage, nextRequestKey), cooldownUntil, budgetAvailableAt);
      if (target > currentTime) {
        await sleep(target - currentTime, signal);
        if (signal?.aborted) throw abortError();
        continue;
      }

      const startedAt = now();
      recentStarts = [...recentStarts.filter((value) => value > startedAt - windowMs), startedAt].slice(-maxRequests);
      storeStarts(storage, recentStarts, recentRequestsKey);
      storeNumber(storage, nextRequestKey, startedAt + spacingMs);
      lastStartedAt = startedAt;
      return;
    }
  }

  async function run(signal?: AbortSignal) {
    if (lockManager) {
      await lockManager.request(lockName, { mode: "exclusive", signal }, () => reserveAndWait(signal));
      return;
    }
    await reserveAndWait(signal);
  }

  function schedule(signal?: AbortSignal) {
    const next = queue.then(() => run(signal), () => run(signal));
    queue = next.then(() => undefined, () => undefined);
    return next;
  }

  function pauseFor(milliseconds: number) {
    const target = now() + Math.max(0, milliseconds);
    cooldownUntil = Math.max(cooldownUntil, target);
    storeNumber(storage, cooldownKey, cooldownUntil);
  }

  return { pauseFor, schedule };
}
