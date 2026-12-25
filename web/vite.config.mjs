import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root,
  plugins: [preact()],
  publicDir: false,
  build: {
    outDir: join(root, "dist"),
    emptyOutDir: true,
    sourcemap: false,
    target: ["es2020", "safari15"],
    assetsDir: "assets",
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:3000",
      "/privacy": "http://127.0.0.1:3000",
      "/terms": "http://127.0.0.1:3000",
      "/support": "http://127.0.0.1:3000",
    },
  },
});
