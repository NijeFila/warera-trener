import type { TrainerAdvice } from "../../domain/trainer/recommend";
import type { TrainerMode, TrainerView } from "../../domain/trainer/views";
import type { ProgressSnapshot } from "../../domain/trainer/workspace";
import type { WealthPoint } from "../../api/wealthHistory";
import type {
  GameConfigResponse,
  ManagerWageStats,
  PlayerProfile,
  PriceMap,
  UserSearchPreview,
} from "../../api/warera/types";
import type { TrainerPanelState } from "./panelState";
import { TrainerError, TrainerNotFound } from "./TrainerEmptyStates";
import { TrainerLoading } from "./TrainerLoading";
import { EconomyView } from "./views/EconomyView";
import { MarketView } from "./views/MarketView";
import { NowView } from "./views/NowView";
import { ProgressView } from "./views/ProgressView";

export function TrainerPanel({
  panelState,
  username,
  profileReady,
  pricesReady,
  rulesReady,
  datesReady,
  errorMessage,
  onRetry,
  suggestions,
  onSelectSuggestion,
  onSelectView,
  profile,
  advice,
  activeView,
  mode,
  onPin,
  onUnpin,
  managerStats,
  ppMoneyValue,
  prices,
  rules,
  marketMinLevel,
  snapshots,
  wealthHistory,
}: {
  panelState: TrainerPanelState;
  username: string;
  profileReady: boolean;
  pricesReady: boolean;
  rulesReady: boolean;
  datesReady: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  suggestions: UserSearchPreview[];
  onSelectSuggestion: (username: string) => void;
  onSelectView: (view: TrainerView) => void;
  profile: PlayerProfile | null | undefined;
  advice: TrainerAdvice | null;
  activeView: TrainerView;
  mode: TrainerMode;
  onPin: () => void;
  onUnpin: () => void;
  managerStats: ManagerWageStats | undefined;
  ppMoneyValue: number | null;
  prices: PriceMap | undefined;
  rules: GameConfigResponse | undefined;
  marketMinLevel: number;
  snapshots: ProgressSnapshot[];
  wealthHistory: WealthPoint[];
}) {
  if (panelState === "loading") {
    return (
      <TrainerLoading
        username={username}
        profileReady={profileReady}
        pricesReady={pricesReady}
        rulesReady={rulesReady}
        datesReady={datesReady}
      />
    );
  }

  if (panelState === "error") {
    return <TrainerError message={errorMessage ?? "Došlo je do neočekivane greške. Probaj ponovo."} onRetry={onRetry} />;
  }

  if (panelState === "not-found") {
    return <TrainerNotFound username={username} suggestions={suggestions} onSelect={onSelectSuggestion} />;
  }

  if (!profile || !advice) {
    return null;
  }

  if (activeView === "sada") {
    return (
      <NowView
        profile={profile}
        advice={advice}
        rules={rules}
        mode={mode}
        onPin={onPin}
        onUnpin={onUnpin}
        onOpenEconomy={() => onSelectView("ekonomija")}
        snapshots={snapshots}
      />
    );
  }

  if (activeView === "ekonomija") {
    return (
      <EconomyView
        profile={profile}
        advice={advice}
        rules={rules}
        managerStats={managerStats}
        ppMoneyValue={ppMoneyValue}
        mode={mode}
      />
    );
  }

  if (activeView === "market" && prices) {
    return <MarketView profile={profile} advice={advice} prices={prices} />;
  }

  if (activeView === "napredak" && rules) {
    return (
      <ProgressView
        profile={profile}
        advice={advice}
        rules={rules}
        marketMinLevel={marketMinLevel}
        snapshots={snapshots}
        wealthHistory={wealthHistory}
        mode={mode}
        onPin={onPin}
      />
    );
  }

  return null;
}
