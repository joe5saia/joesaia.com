// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { env } from "node:process";

// https://astro.build/config
export default defineConfig({
  site: "https://joesaia.com",
  devToolbar: {
    enabled: false,
  },
  build: {
    inlineStylesheets: "always",
  },
  integrations: [
    sitemap({
      // Static HTML in public/ bypasses Astro's route discovery.
      customPages: ["https://joesaia.com/pecia/"],
      filter: (page) =>
        !page.endsWith("/brand-assets/") && !page.endsWith("/design-system/"),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    server: env.AMP_ORB ? { allowedHosts: true } : {},
  },
});
