import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getWarEraErrorMessage } from "../../api/warera/client";
import {
  useDatesQuery,
  useManagerWageStatsQuery,
  usePpMoneyValueQuery,
  usePricesQuery,
  useProfileQuery,
  useRulesQuery,
  useUserSearchQuery,
  useWealthHistoryQuery,
} from "../../api/warera/queries";
import { mergeWealthHistory, recordWealthSnapshot } from "../../api/wealthHistory";
import type { WealthPoint, WealthSnapshot } from "../../api/wealthHistory";
import { createTrainerAdvice } from "../../domain/trainer/recommend";
import { availableViews, resolveView } from "../../domain/trainer/views";
import type { TrainerView } from "../../domain/trainer/views";
import { trackEvent } from "../../lib/analytics";
import { usePageMetadata } from "../../lib/pageMetadata";
import { useNavigate, useParams, useRoute } from "../../lib/router";
import { Shell } from "../../shared/Shell";
import { resolveTrainerPanelState } from "./panelState";
import { TrainerPanel } from "./TrainerPanel";
import { TrainerStickyHeader } from "./TrainerStickyHeader";
import { TrainerViewNav } from "./TrainerViewNav";
import { useDailyProgressSnapshots } from "./useDailyProgressSnapshots";
import { useMoveInBarVisibility } from "./useMoveInBarVisibility";
import { useOwnProfileMode } from "./useOwnProfileMode";
import { useStickyGroupOffset } from "./useStickyGroupOffset";
import "./trainer.css";

export function TrainerPage() {
  const queryClient = useQueryClient();
  const { username = "" } = useParams();
  const route = useRoute();
  const navigate = useNavigate();
  const requestedView = route.name === "profile" ? route.view : null;

  const profileQuery = useProfileQuery(username);
  const datesQuery = useDatesQuery();
  const pricesQuery = usePricesQuery();
  const rulesQuery = useRulesQuery();
  const ppMoneyValueQuery = usePpMoneyValueQuery();
  const managerWageStatsQuery = useManagerWageStatsQuery(Boolean(profileQuery.data));
  const missingProfileSuggestionsQuery = useUserSearchQuery(profileQuery.data === null ? username : "");
  const wealthHistoryQuery = useWealthHistoryQuery(profileQuery.data?.userId);
  const wealthHistory: WealthPoint[] = useMemo(
    () => (wealthHistoryQuery.data ?? []).map((point) => ({ date: point.date, wealth: point.wealth.total, source: point.source })),
    [wealthHistoryQuery.data],
  );

  const lastTrackedProfile = useRef<string | null>(null);
  const missingProfileTracked = useRef<string | null>(null);
  const loadErrorTracked = useRef<string | null>(null);
  const recordedWealthUsers = useRef(new Set<string>());

  const advice = useMemo(() => {
    if (!profileQuery.data || !pricesQuery.data || !rulesQuery.data || !datesQuery.data) {
      return null;
    }
    return createTrainerAdvice(profileQuery.data, pricesQuery.data, rulesQuery.data, datesQuery.data, new Date(), {
      ppMoneyValue: ppMoneyValueQuery.data ?? null,
    });
  }, [datesQuery.data, ppMoneyValueQuery.data, pricesQuery.data, profileQuery.data, rulesQuery.data]);

  const loading = profileQuery.isLoading || pricesQuery.isLoading || rulesQuery.isLoading || datesQuery.isLoading;
  const error: unknown = profileQuery.error ?? pricesQuery.error ?? rulesQuery.error ?? datesQuery.error;
  const errorMessage = error ? getWarEraErrorMessage(error) : null;
  const panelState = resolveTrainerPanelState({
    loading,
    hasError: Boolean(error),
    profileMissing: profileQuery.data === null,
  });
  const retry = useCallback(() => {
    queryClient.invalidateQueries();
  }, [queryClient]);
  const profileReady = Boolean(profileQuery.data);
  const pricesReady = Boolean(pricesQuery.data);
  const rulesReady = Boolean(rulesQuery.data);
  const datesReady = Boolean(datesQuery.data);

  useEffect(() => {
    if (!profileQuery.data) {
      return;
    }
    if (profileQuery.data.username.toLowerCase() !== username.trim().toLowerCase()) {
      return;
    }
    if (lastTrackedProfile.current === profileQuery.data.username) {
      return;
    }

    lastTrackedProfile.current = profileQuery.data.username;
    trackEvent("Otvoren profil", {
      props: {
        level: profileQuery.data.level,
        companies: profileQuery.data.companies.length,
      },
    });
  }, [profileQuery.data, username]);

  usePageMetadata({
    title: profileQuery.data ? `${profileQuery.data.username} | WarEra Trener` : `${username} | WarEra Trener`,
    description: "Personalizovana analiza javnog WarEra profila.",
    path: "/",
    robots: "noindex,follow",
  });

  useEffect(() => {
    if (!profileQuery.data) {
      return;
    }

    const profile = profileQuery.data;
    if (profile.username.toLowerCase() !== username.trim().toLowerCase()) {
      return;
    }
    if (recordedWealthUsers.current.has(profile.userId)) {
      return;
    }

    recordedWealthUsers.current.add(profile.userId);

    recordWealthSnapshot(profile)
      .then((history) => {
        queryClient.setQueryData<WealthSnapshot[]>(["wealth-history", profile.userId], (current) => mergeWealthHistory(current, history));
      })
      .catch((snapshotError) => {
        recordedWealthUsers.current.delete(profile.userId);
        console.warn("[trainer] wealth snapshot failed", snapshotError);
      });
  }, [profileQuery.data, queryClient, username]);

  useEffect(() => {
    if (loading || error || profileQuery.data !== null) {
      return;
    }

    if (missingProfileTracked.current === username) {
      return;
    }

    missingProfileTracked.current = username;
    trackEvent("Profil nije nadjen", { props: { queryLength: username.length } });
  }, [error, loading, profileQuery.data, username]);

  useEffect(() => {
    if (!error) {
      return;
    }

    const trackedMessage = error instanceof Error ? error.message : "Nepoznata greška";
    const errorKey = `${username}:${trackedMessage}`;
    if (loadErrorTracked.current === errorKey) {
      return;
    }

    loadErrorTracked.current = errorKey;
    trackEvent("API greska", { props: { message: trackedMessage } });
  }, [error, username]);

  const { mode, pin, unpin } = useOwnProfileMode(profileQuery.data);

  const views = useMemo(
    () => (profileQuery.data && rulesQuery.data
      ? availableViews(profileQuery.data, rulesQuery.data.user.marketMinLevel)
      : (["sada", "ekonomija"] as TrainerView[])),
    [profileQuery.data, rulesQuery.data],
  );
  const activeView = resolveView(requestedView, views);

  const snapshots = useDailyProgressSnapshots(activeView, mode, profileQuery.data);

  const selectView = useCallback((view: TrainerView) => {
    trackEvent("Promenjen pogled", { props: { view } });
    navigate(`/${encodeURIComponent(username)}${view === "sada" ? "" : `?pogled=${view}`}`);
  }, [navigate, username]);

  const moveInBar = useMoveInBarVisibility(activeView, advice);

  const selectSuggestion = useCallback((selected: string) => {
    trackEvent("Klik predlog igraca", { props: { source: "trainer" } });
    navigate(`/${encodeURIComponent(selected)}`);
  }, [navigate]);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const isInitialPanelFocus = useRef(true);
  useEffect(() => {
    // Skip the scroll on first mount so a fresh visit does not jump; later view switches scroll
    // the panel back above the fold (scroll-padding-top supplies the offset).
    panelRef.current?.focus({ preventScroll: isInitialPanelFocus.current });
    isInitialPanelFocus.current = false;
  }, [activeView]);

  const stickyGroupRef = useRef<HTMLDivElement | null>(null);
  useStickyGroupOffset(stickyGroupRef);

  return (
    <Shell>
      <div className="trainer-page">
        <div className="trainer-sticky-group" ref={stickyGroupRef}>
          <TrainerStickyHeader
            profile={profileQuery.data ?? null}
            username={username}
            move={advice?.headline ?? null}
            showMove={moveInBar}
            advice={advice}
            marketMinLevel={rulesQuery.data?.user.marketMinLevel}
          />
          {/* No view strip until the profile is in: before that `views` falls back to the two
              public views, and the strip would later grow from two tabs to four. */}
          {panelState === "view" ? (
            <TrainerViewNav views={views} active={activeView} onSelect={selectView} />
          ) : null}
        </div>
        <div
          ref={panelRef}
          id={`trainer-panel-${activeView}`}
          role="tabpanel"
          tabIndex={-1}
          aria-labelledby={`trainer-tab-${activeView}`}
          className="trainer-view"
        >
          <TrainerPanel
            panelState={panelState}
            username={username}
            profileReady={profileReady}
            pricesReady={pricesReady}
            rulesReady={rulesReady}
            datesReady={datesReady}
            errorMessage={errorMessage}
            onRetry={retry}
            suggestions={missingProfileSuggestionsQuery.data ?? []}
            onSelectSuggestion={selectSuggestion}
            onSelectView={selectView}
            profile={profileQuery.data}
            advice={advice}
            activeView={activeView}
            mode={mode}
            onPin={pin}
            onUnpin={unpin}
            managerStats={managerWageStatsQuery.data}
            ppMoneyValue={ppMoneyValueQuery.data ?? null}
            prices={pricesQuery.data}
            rules={rulesQuery.data}
            marketMinLevel={rulesQuery.data?.user.marketMinLevel ?? 0}
            snapshots={snapshots}
            wealthHistory={wealthHistory}
          />
        </div>
      </div>
    </Shell>
  );
}
