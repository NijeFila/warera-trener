import type { PlayerProfile } from "./warera/types";

export type WealthSnapshot = {
  date: string;
  capturedAt: string;
  wealth: PlayerProfile["wealth"];
  source: "local" | "spywarera";
};

export type WealthPoint = {
  date: string;
  wealth: number;
  source: "local" | "spywarera";
};

type WealthHistoryResponse = {
  history: WealthSnapshot[];
};

export function mergeWealthHistory(current: WealthSnapshot[] = [], incoming: WealthSnapshot[]) {
  const byDate = new Map(current.map((point) => [point.date, point]));
  for (const point of incoming) {
    const existing = byDate.get(point.date);
    if (!existing || point.source === "local" || existing.source !== "local") {
      byDate.set(point.date, point);
    }
  }
  return [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date)).slice(-90);
}

export async function fetchWealthHistory(userId: string) {
  const response = await fetch(`/api/wealth-history?userId=${encodeURIComponent(userId)}`);
  if (!response.ok) {
    throw new Error("Wealth history nije dostupna.");
  }

  const payload = (await response.json()) as WealthHistoryResponse;
  return payload.history;
}

export async function recordWealthSnapshot(profile: PlayerProfile) {
  const response = await fetch("/api/wealth-snapshot", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId: profile.userId }),
  });

  if (!response.ok) {
    throw new Error("Wealth snapshot nije snimljen.");
  }

  const payload = (await response.json()) as WealthHistoryResponse & { ok: boolean };
  return payload.history;
}
