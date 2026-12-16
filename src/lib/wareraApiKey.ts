export const WARERA_API_KEY_STORAGE = "warera-trener-api-key";
export const WARERA_API_KEY_EVENT = "warera-api-key-changed";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readWarEraApiKey() {
  if (!canUseStorage()) {
    return "";
  }

  return window.localStorage.getItem(WARERA_API_KEY_STORAGE)?.trim() ?? "";
}

export function saveWarEraApiKey(value: string) {
  if (!canUseStorage()) {
    return "";
  }

  const normalized = value.trim();
  if (normalized) {
    window.localStorage.setItem(WARERA_API_KEY_STORAGE, normalized);
  } else {
    window.localStorage.removeItem(WARERA_API_KEY_STORAGE);
  }

  window.dispatchEvent(new CustomEvent(WARERA_API_KEY_EVENT, { detail: normalized }));
  return normalized;
}

export function hasWarEraApiKey() {
  return readWarEraApiKey().length > 0;
}
