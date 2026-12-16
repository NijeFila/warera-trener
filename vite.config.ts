import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const serverUrl = "http://127.0.0.1:4173";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: serverUrl,
        changeOrigin: true,
        configure(proxy) {
          // The server rejects cross-origin POSTs, so present the proxied request as same-origin.
          proxy.on("proxyReq", (proxyRequest) => {
            proxyRequest.setHeader("origin", serverUrl);
          });
        },
      },
      "/healthz": serverUrl,
      "/readyz": serverUrl,
    },
  },
  build: {
    sourcemap: false,
  },
  test: {
    exclude: ["tests/e2e/**", "**/node_modules/**"],
  },
});
