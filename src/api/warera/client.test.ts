import { describe, expect, it, vi } from "vitest";
import { createWarEraClient, WarEraApiError } from "./client";

describe("WarEra client", () => {
  it("does not call fetch when the query was canceled", async () => {
    const fetchImpl = vi.fn();
    const scheduler = { schedule: vi.fn(async (signal?: AbortSignal) => {
      if (signal?.aborted) throw new DOMException("Canceled", "AbortError");
    }), pauseFor: vi.fn() };
    const client = createWarEraClient({ fetchImpl, scheduler, readApiKey: () => "" });
    const controller = new AbortController();
    controller.abort();

    await expect(client<{ ok: boolean }>("test.procedure", {}, { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("applies Retry-After to the shared scheduler after a 429", async () => {
    const scheduler = { schedule: vi.fn(async () => undefined), pauseFor: vi.fn() };
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 429, headers: { "Retry-After": "3" } }));
    const client = createWarEraClient({ fetchImpl, scheduler, readApiKey: () => "" });

    await expect(client("test.procedure")).rejects.toBeInstanceOf(WarEraApiError);
    expect(scheduler.pauseFor).toHaveBeenCalledWith(3_000);
  });

  it("uses the authenticated scheduler when an API key is available", async () => {
    const scheduler = { schedule: vi.fn(async () => undefined), pauseFor: vi.fn() };
    const authenticatedScheduler = { schedule: vi.fn(async () => undefined), pauseFor: vi.fn() };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ result: { data: { ok: true } } }), { status: 200 }));
    const client = createWarEraClient({
      fetchImpl,
      scheduler,
      authenticatedScheduler,
      readApiKey: () => "saved-key",
    });

    await client("test.procedure");

    expect(authenticatedScheduler.schedule).toHaveBeenCalledOnce();
    expect(scheduler.schedule).not.toHaveBeenCalled();
    expect(fetchImpl).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      headers: expect.objectContaining({ "x-api-key": "saved-key" }),
    }));
  });
});
