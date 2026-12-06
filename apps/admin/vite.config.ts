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
    alias: {
      "@stoa-mobile-app": resolve(__dirname, "../mobile/src/App.tsx"),
      "@tauri-apps/plugin-notification": resolve(
        __dirname,
        "./src/lib/tauriNotificationStub.ts"
      ),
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
