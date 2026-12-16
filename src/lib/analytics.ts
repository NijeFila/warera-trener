type PlausibleEventOptions = {
  props?: Record<string, string | number | boolean>;
  revenue?: { currency: string; amount: number };
  callback?: () => void;
  url?: string;
};

type PlausibleWindow = Window & {
  plausible?: ((eventName: string, options?: PlausibleEventOptions) => void) & {
    q?: Array<[string, PlausibleEventOptions | undefined]>;
    init?: (options: Record<string, unknown>) => void;
  };
};

const PLAUSIBLE_SCRIPT_ID = "plausible-tracker";

function getApiHost() {
  return (import.meta.env.VITE_PLAUSIBLE_API_HOST?.trim() || "").replace(/\/$/, "");
}

function getDomain() {
  return import.meta.env.VITE_PLAUSIBLE_DOMAIN?.trim() || window.location.hostname;
}

function getScriptIntegrity() {
  return import.meta.env.VITE_PLAUSIBLE_SCRIPT_INTEGRITY?.trim() || "";
}

function shouldTrack() {
  if (import.meta.env.VITE_PLAUSIBLE_ENABLED === "false" || !getApiHost()) {
    return false;
  }

  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return import.meta.env.VITE_PLAUSIBLE_CAPTURE_LOCALHOST === "true";
  }

  return true;
}

function ensureQueue(windowObject: PlausibleWindow) {
  if (windowObject.plausible) {
    return;
  }

  const plausibleQueue = ((eventName: string, options?: PlausibleEventOptions) => {
    plausibleQueue.q = plausibleQueue.q || [];
    plausibleQueue.q.push([eventName, options]);
  }) as NonNullable<PlausibleWindow["plausible"]>;

  plausibleQueue.init = (options: Record<string, unknown>) => {
    (plausibleQueue as typeof plausibleQueue & { o?: Record<string, unknown> }).o = options;
  };

  windowObject.plausible = plausibleQueue;
}

export function initAnalytics() {
  if (typeof window === "undefined" || !shouldTrack()) {
    return;
  }

  const windowObject = window as PlausibleWindow;
  const apiHost = getApiHost();
  ensureQueue(windowObject);
  windowObject.plausible?.init?.({
    domain: getDomain(),
    endpoint: `${apiHost}/api/event`,
    hashBasedRouting: false,
    trackLocalhost: import.meta.env.VITE_PLAUSIBLE_CAPTURE_LOCALHOST === "true",
  });

  if (document.getElementById(PLAUSIBLE_SCRIPT_ID)) {
    return;
  }

  const script = document.createElement("script");
  script.id = PLAUSIBLE_SCRIPT_ID;
  script.defer = true;
  script.src = `${apiHost}/js/script.js`;
  script.setAttribute("data-domain", getDomain());
  const integrity = getScriptIntegrity();
  if (integrity) {
    script.integrity = integrity;
    script.crossOrigin = "anonymous";
  }
  document.head.appendChild(script);
}

export function trackEvent(eventName: string, options?: PlausibleEventOptions) {
  if (typeof window === "undefined" || !shouldTrack()) {
    return;
  }

  const windowObject = window as PlausibleWindow;
  windowObject.plausible?.(eventName, options);
}

export function trackPageview(url?: string) {
  trackEvent("pageview", url ? { url } : undefined);
}
