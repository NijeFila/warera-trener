import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

function isLoopback(value) {
  return value === "127.0.0.1" || value === "::1" || value === "::ffff:127.0.0.1";
}

export function requestIp(req, { trustProxy = false } = {}) {
  const remoteAddress = req.socket?.remoteAddress || "unknown";
  if (!trustProxy || !isLoopback(remoteAddress)) {
    return remoteAddress;
  }
  const forwarded = String(req.headers?.["x-forwarded-for"] || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .at(-1);
  return forwarded && isIP(forwarded) ? forwarded : remoteAddress;
}

export function bearerTokenMatches(req, expectedToken) {
  if (!expectedToken) return false;
  const authorization = String(req.headers?.authorization || "");
  if (!authorization.startsWith("Bearer ")) return false;
  const suppliedToken = authorization.slice(7);
  const supplied = Buffer.from(suppliedToken);
  const expected = Buffer.from(expectedToken);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function createRateLimiter({ windowMs, maxBuckets = 10_000, now = Date.now }) {
  const buckets = new Map();

  function evictExpired(currentTime) {
    for (const [key, bucket] of buckets) {
      if (currentTime >= bucket.resetAt) buckets.delete(key);
    }
  }

  function check(key, limit) {
    const currentTime = now();
    evictExpired(currentTime);
    const bucket = buckets.get(key);
    if (!bucket) {
      while (buckets.size >= maxBuckets) buckets.delete(buckets.keys().next().value);
      buckets.set(key, { count: 1, resetAt: currentTime + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1_000)) };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { check, size: () => buckets.size };
}
