import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Use Play App Signing's public SHA-256, never an upload/debug key or a fabricated fingerprint.
  const fingerprint = loadEnv(mode, process.cwd(), "ANDROID_APP_").ANDROID_APP_SHA256?.trim();
  return {
    plugins: [
      react(),
      {
        name: "android-app-links",
        apply: "build",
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
    server: { port: 5173 },
  };
});
