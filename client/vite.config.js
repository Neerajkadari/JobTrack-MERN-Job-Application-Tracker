import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// During development the React dev server runs on 5173 and forwards /api to the
// Express server on 8080, so the front end can call the API with a plain fetch.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:8080" },
  },
  build: { outDir: "dist" },
});
