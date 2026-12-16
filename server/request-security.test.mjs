import { describe, expect, it } from "vitest";
import { bearerTokenMatches, createRateLimiter, requestIp } from "./request-security.mjs";

function request(headers = {}, remoteAddress = "127.0.0.1") {
  return { headers, socket: { remoteAddress } };
}

describe("request security", () => {
  it("accepts the admin token only as an exact Bearer credential", () => {
    expect(bearerTokenMatches(request({ authorization: "Bearer same-token" }), "same-token")).toBe(true);
    expect(bearerTokenMatches(request({ authorization: "Bearer wrong" }), "same-token")).toBe(false);
    expect(bearerTokenMatches(request({}), "same-token")).toBe(false);
    expect(bearerTokenMatches(request({ authorization: "Basic same-token" }), "same-token")).toBe(false);
  });

  it("uses the last forwarded hop only when a loopback proxy is trusted", () => {
    const req = request({ "x-forwarded-for": "spoofed, 198.51.100.10" });
    expect(requestIp(req, { trustProxy: false })).toBe("127.0.0.1");
    expect(requestIp(req, { trustProxy: true })).toBe("198.51.100.10");
    expect(requestIp(request({ "x-forwarded-for": "spoofed" }, "203.0.113.8"), { trustProxy: true })).toBe("203.0.113.8");
  });

  it("evicts expired buckets and never exceeds its configured bucket ceiling", () => {
    let now = 0;
    const limiter = createRateLimiter({ windowMs: 1_000, maxBuckets: 2, now: () => now });
    expect(limiter.check("feedback:a", 1)).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.check("feedback:b", 1).allowed).toBe(true);
    expect(limiter.check("feedback:c", 1).allowed).toBe(true);
    expect(limiter.size()).toBe(2);
    now = 2_000;
    expect(limiter.check("feedback:d", 1).allowed).toBe(true);
    expect(limiter.size()).toBe(1);
  });
});
