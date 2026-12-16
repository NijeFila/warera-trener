import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

function safeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function toSummary(row) {
  if (!row || typeof row !== "object" || typeof row.userId !== "string" || typeof row.username !== "string") {
    return null;
  }
  const firstViewedAt = typeof row.firstViewedAt === "string" ? row.firstViewedAt : row.viewedAt;
  const lastViewedAt = typeof row.lastViewedAt === "string" ? row.lastViewedAt : row.viewedAt;
  if (typeof firstViewedAt !== "string" || typeof lastViewedAt !== "string") {
    return null;
  }
  return {
    userId: row.userId.slice(0, 80),
    username: row.username.slice(0, 80),
    level: safeNumber(row.level),
    companies: safeNumber(row.companies),
    firstViewedAt,
    lastViewedAt,
    views: Math.max(1, Math.floor(safeNumber(row.views) || 1)),
  };
}

function aggregate(rows) {
  const byUser = new Map();
  for (const row of rows) {
    const next = toSummary(row);
    if (!next) continue;
    const current = byUser.get(next.userId);
    if (!current) {
      byUser.set(next.userId, next);
      continue;
    }
    current.username = next.username;
    current.level = next.level;
    current.companies = next.companies;
    current.firstViewedAt = current.firstViewedAt < next.firstViewedAt ? current.firstViewedAt : next.firstViewedAt;
    current.lastViewedAt = current.lastViewedAt > next.lastViewedAt ? current.lastViewedAt : next.lastViewedAt;
    current.views += next.views;
  }
  return [...byUser.values()].sort((left, right) => right.lastViewedAt.localeCompare(left.lastViewedAt));
}

export function createProfileViewStore({ filePath, maxUsers = 2_000, now = () => new Date() }) {
  let writeQueue = Promise.resolve();

  async function readRows() {
    let raw;
    try {
      raw = await readFile(filePath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") return [];
      throw error;
    }
    return raw.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    }).filter(Boolean);
  }

  async function persist(rows) {
    await mkdir(dirname(filePath), { recursive: true });
    const tempFile = `${filePath}.${process.pid}.tmp`;
    const body = rows.map((row) => JSON.stringify(row)).join("\n");
    await writeFile(tempFile, body ? `${body}\n` : "", "utf8");
    await rename(tempFile, filePath);
  }

  async function list() {
    return aggregate(await readRows()).slice(0, maxUsers);
  }

  async function record(profile) {
    const task = async () => {
      const viewedAt = now().toISOString();
      const rows = aggregate([
        ...(await readRows()),
        {
          userId: profile.userId,
          username: profile.username,
          level: profile.level,
          companies: profile.companies,
          viewedAt,
        },
      ]).slice(0, maxUsers);
      await persist(rows);
      return rows;
    };
    const next = writeQueue.then(task, task);
    writeQueue = next.then(() => undefined, () => undefined);
    return next;
  }

  return { list, record };
}
