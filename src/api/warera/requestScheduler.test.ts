import { describe, expect, it, vi } from "vitest";
import { createRequestScheduler } from "./requestScheduler";

describe("WarEra request scheduler", () => {
  it("allows a safe burst instead of spacing every request across the full minute", async () => {
    let now = 0;
    const starts: number[] = [];
    const scheduler = createRequestScheduler({
      spacingMs: 250,
      now: () => now,
      sleep: async (milliseconds) => { now += milliseconds; },
    });

    await Promise.all(Array.from({ length: 36 }, async () => {
      await scheduler.schedule();
      starts.push(now);
    }));

    expect(starts[0]).toBe(0);
    expect(starts.at(-1)).toBe(8_750);
  });

  it("never exceeds the rolling request budget", async () => {
    let now = 0;
    const starts: number[] = [];
    const scheduler = createRequestScheduler({
      spacingMs: 100,
      windowMs: 1_000,
      maxRequests: 3,
      now: () => now,
      sleep: async (milliseconds) => { now += milliseconds; },
    });

    await Promise.all(Array.from({ length: 5 }, async () => {
      await scheduler.schedule();
      starts.push(now);
    }));

    expect(starts).toEqual([0, 100, 200, 1_000, 1_100]);
  });

  it("shares the rolling budget through browser storage", async () => {
    let now = 0;
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const options = {
      spacingMs: 100,
      windowMs: 1_000,
      maxRequests: 3,
      now: () => now,
      sleep: async (milliseconds: number) => { now += milliseconds; },
      storage,
    };
    const firstTab = createRequestScheduler(options);
    await firstTab.schedule();
    await firstTab.schedule();
    await firstTab.schedule();

    const secondTab = createRequestScheduler(options);
    await secondTab.schedule();

    expect(now).toBe(1_000);
  });

  it("keeps authenticated and anonymous browser budgets separate", async () => {
    let now = 0;
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const schedulerOptions = {
      spacingMs: 0,
      windowMs: 1_000,
      maxRequests: 1,
      now: () => now,
      sleep: async (milliseconds: number) => { now += milliseconds; },
      storage,
      lockManager: null,
    };
    const anonymous = createRequestScheduler(schedulerOptions);
    const authenticated = createRequestScheduler({ ...schedulerOptions, namespace: "authenticated" });

    await anonymous.schedule();
    await authenticated.schedule();

    expect(now).toBe(0);
  });

  it("applies a shared Retry-After cooldown to later work", async () => {
    let now = 0;
    const scheduler = createRequestScheduler({
      spacingMs: 250,
      now: () => now,
      sleep: async (milliseconds) => { now += milliseconds; },
    });
    await scheduler.schedule();
    scheduler.pauseFor(2_000);
    await scheduler.schedule();
    expect(now).toBe(2_000);
  });

  it("rejects canceled work before it enters the network queue", async () => {
    const sleep = vi.fn(async () => undefined);
    const scheduler = createRequestScheduler({ spacingMs: 250, sleep });
    const controller = new AbortController();
    controller.abort();

    await expect(scheduler.schedule(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(sleep).not.toHaveBeenCalled();
  });
});
