import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  site: process.env.PUBLIC_SITE_URL || "http://localhost:4321",
  base: process.env.PUBLIC_BASE_PATH || "/",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  // Emit every CSS asset (e.g. the Materia hand cursor) as a file, never an inlined data: URI, so a strict img-src 'self' CSP works.
  vite: { build: { assetsInlineLimit: 0 } },
});
