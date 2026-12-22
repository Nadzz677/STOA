// @ts-expect-error Node built-ins are available in Vite's runtime even without @types/node
import { dirname, resolve } from "node:path";
// @ts-expect-error Node built-ins are available in Vite's runtime even without @types/node
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// @ts-expect-error import.meta.url is provided by Node ESM at Vite runtime
const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@stoa-mobile-app": resolve(__dirname, "../mobile/src/App.tsx"),
      "@stoa-mobile-preview-overlay": resolve(__dirname, "../mobile/src/lib/previewOverlay.ts"),
      "@tauri-apps/plugin-notification": resolve(
        __dirname,
        "./src/lib/tauriNotificationStub.ts"
      ),
      react: resolve(__dirname, "./node_modules/react"),
      "react-dom": resolve(__dirname, "./node_modules/react-dom"),
      "lucide-react": resolve(__dirname, "./node_modules/lucide-react"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          icons: ["lucide-react"],
        },
      },
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    fs: {
      allow: [resolve(__dirname, "..")],
    },
  },
});
