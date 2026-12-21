import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

/**
 * Dev/preview mem-proxy /api ke server API (target via env), sehingga kode
 * klien selalu memakai origin relatif â€” produksi tinggal same-origin (atau
 * set VITE_API_BASE bila API benar-benar di host lain + CORS).
 */
const devProxyTarget = process.env.VITE_API_PROXY ?? "http://localhost:8787";
const previewProxyTarget = process.env.PREVIEW_API_PROXY ?? "http://localhost:8787";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        name: "RimbunID",
        short_name: "RimbunID",
        description: "Deteksi kesehatan tanaman dari foto.",
        theme_color: "#1E4620",
        background_color: "#F9F9F9",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webp,woff2}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    proxy: { "/api": { target: devProxyTarget, changeOrigin: true } },
  },
  preview: {
    proxy: { "/api": { target: previewProxyTarget, changeOrigin: true } },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: ["src/**/*.test.*", "src/test/**", "src/main.tsx"],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
