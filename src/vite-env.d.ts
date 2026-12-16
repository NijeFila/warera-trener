/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLAUSIBLE_ENABLED?: string;
  readonly VITE_PLAUSIBLE_API_HOST?: string;
  readonly VITE_PLAUSIBLE_DOMAIN?: string;
  readonly VITE_PLAUSIBLE_CAPTURE_LOCALHOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
