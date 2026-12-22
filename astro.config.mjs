// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://leandrojerse.com",
  // every page is still a file; only src/pages/api/ask.ts runs on the server
  adapter: vercel({ maxDuration: 20 }),
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
