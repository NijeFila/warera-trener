import { useEffect, useRef } from "react";
import { trackEvent, trackPageview } from "../lib/analytics";
import { matchRoute, useLocation } from "../lib/router";

export function AnalyticsTracker() {
  const location = useLocation();
  const lastFiredKey = useRef<string | null>(null);

  useEffect(() => {
    const route = matchRoute(location.pathname, location.search);
    const path = route.name === "profile" ? "/profil" : location.pathname;
    const key = route.name === "profile" ? `/profil:${route.username}` : location.pathname;
    if (lastFiredKey.current === key) {
      return;
    }

    lastFiredKey.current = key;
    const url = `${window.location.origin}${path}`;
    trackPageview(url);
    trackEvent("Ruta promena", { props: { path } });
  }, [location.hash, location.pathname, location.search]);

  return null;
}
