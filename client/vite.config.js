import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the React dev server (5173) proxies /api (and locally stored
// uploads) to the Express server (8080). Because the browser only ever talks
// to one origin, the existing session cookie works unchanged: no CORS, no
// secrets in the client.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
      "/uploads": "http://localhost:8080",
      "/medicare-icon.png": "http://localhost:8080"
    }
  },
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 700
  }
});
