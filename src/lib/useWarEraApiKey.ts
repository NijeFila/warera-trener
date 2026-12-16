import { useEffect, useState } from "react";
import { hasWarEraApiKey, WARERA_API_KEY_EVENT, WARERA_API_KEY_STORAGE } from "./wareraApiKey";

/** Whether a WarEra key is stored, kept in sync with changes made in this tab and in others. */
export function useHasWarEraApiKey() {
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    const sync = () => setHasKey(hasWarEraApiKey());
    sync();

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === WARERA_API_KEY_STORAGE) sync();
    };

    window.addEventListener(WARERA_API_KEY_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(WARERA_API_KEY_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return hasKey;
}
