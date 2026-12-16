import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import { createProfileViewStore } from "./profile-view-store.mjs";

const tempDirs = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("profile view store", () => {
  it("aggregates repeated views and keeps a bounded number of recent users", async () => {
    const directory = await mkdtemp(join(tmpdir(), "warera-profile-store-"));
    tempDirs.push(directory);
    const filePath = join(directory, "profile-views.jsonl");
    let instant = 0;
    const store = createProfileViewStore({
      filePath,
      maxUsers: 2,
      now: () => new Date(`2026-08-11T12:00:0${instant++}.000Z`),
    });

    await store.record({ userId: "u1", username: "One", level: 1, companies: 1 });
    await store.record({ userId: "u1", username: "One", level: 2, companies: 2 });
    await store.record({ userId: "u2", username: "Two", level: 3, companies: 3 });
    await store.record({ userId: "u3", username: "Three", level: 4, companies: 4 });

    await expect(store.list()).resolves.toEqual([
      expect.objectContaining({ userId: "u3", views: 1 }),
      expect.objectContaining({ userId: "u2", views: 1 }),
    ]);
    const persistedRows = (await readFile(filePath, "utf8")).trim().split("\n");
    expect(persistedRows).toHaveLength(2);
  });

  it("migrates legacy append-only rows into bounded summaries", async () => {
    const directory = await mkdtemp(join(tmpdir(), "warera-profile-store-"));
    tempDirs.push(directory);
    const filePath = join(directory, "profile-views.jsonl");
    await writeFile(filePath, [
      { userId: "u1", username: "One", level: 1, companies: 1, viewedAt: "2026-08-10T10:00:00.000Z" },
      { userId: "u1", username: "One", level: 2, companies: 2, viewedAt: "2026-08-11T10:00:00.000Z" },
    ].map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");
    const store = createProfileViewStore({ filePath, maxUsers: 10 });

    await expect(store.list()).resolves.toEqual([
      {
        userId: "u1",
        username: "One",
        level: 2,
        companies: 2,
        firstViewedAt: "2026-08-10T10:00:00.000Z",
        lastViewedAt: "2026-08-11T10:00:00.000Z",
        views: 2,
      },
    ]);
  });
});
