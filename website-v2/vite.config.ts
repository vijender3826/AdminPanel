import { existsSync, readFileSync } from "node:fs";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";

// Local website only. Never forward unrelated API paths, session cookies,
// or a cross-site request with its Origin stripped.
export const localProxy: ProxyOptions = {
  target: "http://127.0.0.1:5030",
  changeOrigin: true,
  bypass(req) {
    const host = req.headers.host;
    if (!host || !/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return false;
    if (req.headers.origin && req.headers.origin !== "http://" + host) return false;
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin" && site !== "none") return false;
    const route = req.url?.split("?", 1)[0] ?? "";
    if (!route.startsWith("/") || route.startsWith("//") || route.includes("\\") ||
        /%(?:2f|5c|2e)/i.test(route) || /\/\.{1,2}(?:\/|$)/.test(route)) return false;
    if (route === "/api/contact/create") {
      if (req.method !== "POST" || req.headers.origin !== "http://" + host ||
          !/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] ?? "")) return false;
    } else if (req.method !== "GET" || !(route === "/api/web/showcase" || route === "/api/web/plans" || route.startsWith("/uploads/"))) {
      return false;
    }
    delete req.headers.origin;
    delete req.headers.referer;
    delete req.headers.cookie;
    delete req.headers.authorization;
  },
};

export default defineConfig(({ mode, command, isPreview }) => {
  // Use Play App Signing's public SHA-256, never an upload/debug key or a fabricated fingerprint.
  const fingerprint = loadEnv(mode, process.cwd(), "ANDROID_APP_").ANDROID_APP_SHA256?.trim();
  return {
    plugins: [
      react(),
      {
        // Inline the ribbon before CSS and React so slow loads need no extra request.
        name: "inline-site-loader",
        transformIndexHtml(html) {
          const loader = readFileSync("public/brand/loader.js", "utf8");
          return html.replace("<!--site-loader-->", () => `<script>${loader}</script>`);
        },
      },
      {
        // Vercel serves public/privacy-policy.html as /privacy-policy (cleanUrls). Do the same locally.
        name: "clean-policy-urls",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            const path = req.url?.split("?", 1)[0] ?? "";
            if (/^\/[a-z-]+$/.test(path) && existsSync(`public${path}.html`)) req.url = `${path}.html`;
            next();
          });
        },
      },
      {
        name: "android-app-links",
        apply: (_, env) => env.command === "build" && !env.isSsrBuild,
        buildStart() {
          if (!fingerprint) {
            this.warn("ANDROID_APP_SHA256 missing: Android app links will use the web fallback.");
            return;
          }
          if (!/^(?:[0-9a-f]{2}:){31}[0-9a-f]{2}$/i.test(fingerprint)) {
            this.error("Expected a colon-separated Play signing SHA-256 fingerprint");
          }
          this.emitFile({
            type: "asset",
            fileName: ".well-known/assetlinks.json",
            source: JSON.stringify([{
              relation: ["delegate_permission/common.handle_all_urls"],
              target: {
                namespace: "android_app",
                package_name: "com.collabskool",
                sha256_cert_fingerprints: [fingerprint.toUpperCase()],
              },
            }]),
          });
        },
      },
    ],
    server: {
      port: 5173,
      ...(command === "serve" && !isPreview && {
        cors: false,
        proxy: {
          "^/api/(web/(showcase|plans)|contact/create)(\\?|$)": localProxy,
          "/uploads/": localProxy,
        },
      }),
    },
  };
});
