import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type BrowserLocation = {
  hash: string;
  pathname: string;
  search: string;
};

type RouterContextValue = {
  location: BrowserLocation;
  navigate: (path: string) => void;
};

export type AppRoute =
  | { name: "home" }
  | { name: "guide" }
  | { name: "privacy" }
  | { name: "profile"; username: string; view: string | null }
  | { name: "not-found" };

export function matchRoute(pathname: string, search = ""): AppRoute {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (normalized === "/") return { name: "home" };
  if (normalized === "/vodic") return { name: "guide" };
  if (normalized === "/privatnost") return { name: "privacy" };
  const match = normalized.match(/^\/([^/]+)$/);
  if (!match) return { name: "not-found" };
  try {
    const username = decodeURIComponent(match[1]).trim();
    if (!username) return { name: "not-found" };
    const view = new URLSearchParams(search).get("pogled");
    return { name: "profile", username, view: view || null };
  } catch {
    return { name: "not-found" };
  }
}

const RouterContext = createContext<RouterContextValue | null>(null);

function currentLocation(): BrowserLocation {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
  };
}

export function BrowserRouter({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(currentLocation);

  useEffect(() => {
    const handlePopState = () => setLocation(currentLocation());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const target = new URL(path, window.location.origin);
    if (target.origin !== window.location.origin) {
      throw new Error("Navigation is limited to this site.");
    }

    window.history.pushState(null, "", `${target.pathname}${target.search}${target.hash}`);
    setLocation(currentLocation());
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const value = useMemo(() => ({ location, navigate }), [location, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter() {
  const router = useContext(RouterContext);
  if (!router) {
    throw new Error("Router hooks must be used inside BrowserRouter.");
  }
  return router;
}

export function useLocation() {
  return useRouter().location;
}

export function useNavigate() {
  return useRouter().navigate;
}

export function useParams() {
  const { pathname, search } = useLocation();
  const route = matchRoute(pathname, search);
  return { username: route.name === "profile" ? route.username : "" };
}

export function useRoute() {
  const { pathname, search } = useLocation();
  return matchRoute(pathname, search);
}
