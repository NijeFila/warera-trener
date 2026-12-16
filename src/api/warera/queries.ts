import { useQuery } from "@tanstack/react-query";
import { isRetriableWarEraError } from "./client";
import { fetchDates } from "./dates";
import { fetchPrices } from "./prices";
import { fetchManagerWageStats, fetchPpMoneyValue } from "./economy";
import { fetchProfile, searchUsers } from "./profile";
import { fetchRules } from "./rules";
import { fetchTradingOrderBook } from "./orders";
import { fetchCompanyRosters } from "./workforce";
import type { PlayerProfile } from "./types";
import { fetchWealthHistory } from "../wealthHistory";
import { fetchMarketHistory } from "../marketHistory";

const REFRESH_MS = 5 * 60 * 1000;

function retryTransientErrors(failureCount: number, error: unknown) {
  return failureCount < 3 && isRetriableWarEraError(error);
}

function retryDelay(attemptIndex: number) {
  return Math.min(1000 * 2 ** attemptIndex, 8000);
}

export function useRulesQuery() {
  return useQuery({
    queryKey: ["warera", "rules"],
    queryFn: ({ signal }) => fetchRules(signal),
    staleTime: 60 * 60 * 1000,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useDatesQuery() {
  return useQuery({
    queryKey: ["warera", "dates"],
    queryFn: ({ signal }) => fetchDates(signal),
    staleTime: REFRESH_MS,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function usePricesQuery() {
  return useQuery({
    queryKey: ["warera", "prices"],
    queryFn: ({ signal }) => fetchPrices(signal),
    staleTime: REFRESH_MS,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useProfileQuery(username: string) {
  return useQuery({
    queryKey: ["warera", "profile", username.trim().toLowerCase()],
    queryFn: ({ signal }) => fetchProfile(username, signal),
    enabled: username.trim().length > 0,
    staleTime: REFRESH_MS,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function usePpMoneyValueQuery() {
  return useQuery({
    queryKey: ["warera", "pp-money-value"],
    queryFn: ({ signal }) => fetchPpMoneyValue(signal),
    staleTime: 60 * 60 * 1000,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useManagerWageStatsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ["warera", "manager-wage-stats"],
    queryFn: ({ signal }) => fetchManagerWageStats(signal),
    enabled,
    staleTime: REFRESH_MS,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useUserSearchQuery(username: string) {
  return useQuery({
    queryKey: ["warera", "user-search", username.trim().toLowerCase()],
    queryFn: ({ signal }) => searchUsers(username, signal),
    enabled: username.trim().length >= 2,
    staleTime: 60_000,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useWealthHistoryQuery(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["wealth-history", userId],
    queryFn: () => fetchWealthHistory(userId ?? ""),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

export function useMarketHistoryQuery(itemCodes: string[]) {
  const normalized = [...new Set(itemCodes.filter(Boolean))].sort();
  return useQuery({
    queryKey: ["market-history", ...normalized],
    queryFn: () => fetchMarketHistory(normalized),
    enabled: normalized.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useTradingOrderBookQuery(itemCode: string, enabled = true) {
  return useQuery({
    queryKey: ["warera", "trading-orders", itemCode],
    queryFn: ({ signal }) => fetchTradingOrderBook(itemCode, signal),
    enabled: enabled && itemCode.length > 0,
    staleTime: 60_000,
    retry: retryTransientErrors,
    retryDelay,
  });
}

export function useWorkforceQuery(profile: PlayerProfile, hasApiKey: boolean) {
  const companyIds = profile.companies.map((company) => company.id);
  return useQuery({
    queryKey: ["warera", "workforce", profile.userId, companyIds.join(","), hasApiKey],
    queryFn: ({ signal }) => fetchCompanyRosters(profile.companies, signal),
    enabled: hasApiKey && companyIds.length > 0,
    staleTime: REFRESH_MS,
    retry: retryTransientErrors,
    retryDelay,
  });
}
