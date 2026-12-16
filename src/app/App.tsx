import { lazy, Suspense, useEffect, useState } from "react";
import { LandingPage } from "../pages/LandingPage";
import { AnalyticsTracker } from "../shared/AnalyticsTracker";
import { useRoute } from "../lib/router";
import { AppErrorBoundary } from "./AppErrorBoundary";

const TrainerPage = lazy(() => import("../pages/trainer/TrainerPage").then((module) => ({ default: module.TrainerPage })));
const GuidePage = lazy(() => import("../pages/GuidePage").then((module) => ({ default: module.GuidePage })));
const PrivacyPage = lazy(() => import("../pages/PrivacyPage").then((module) => ({ default: module.PrivacyPage })));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage").then((module) => ({ default: module.NotFoundPage })));

function RouteLoadingFallback() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="route-loading" aria-busy="true">
      {visible ? <span role="status">Učitavam stranu…</span> : null}
    </main>
  );
}

export function App() {
  const route = useRoute();
  const page = route.name === "home"
    ? <LandingPage />
    : route.name === "guide"
      ? <GuidePage />
      : route.name === "privacy"
        ? <PrivacyPage />
        : route.name === "profile"
          ? <TrainerPage />
          : <NotFoundPage />;

  return (
    <>
      <AnalyticsTracker />
      <AppErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
          {page}
        </Suspense>
      </AppErrorBoundary>
    </>
  );
}
