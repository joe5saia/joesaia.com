import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

// Cloudflare's shared preset (project-guides wiki, TP-16), oxlint's correctness and
// suspicious categories (TP-28), and the rules ported from eslint-plugin-astro's
// recommended config. Template rules oxlint cannot see run in
// lint/astro-templates.mjs (AGENTS.md, "Lint rules").
export default defineConfig({
  ...cloudflare,
  jsPlugins: [...(cloudflare.jsPlugins ?? []), "./lint/astro-plugin.mjs"],
  categories: {
    correctness: "error",
    suspicious: "warn",
  },
  ignorePatterns: [
    ...(cloudflare.ignorePatterns ?? []),
    "dist/**",
    ".astro/**",
    ".agents/skills/**",
    "public/pecia/**",
  ],
  rules: {
    ...cloudflare.rules,
    // The preset turns no-console off from 0.4.0. Keep it on here; the overrides
    // below exempt the files where printing is the output.
    "no-console": "error",

    "astro/no-exports-from-components": "error",
    "astro/no-prerender-export-outside-pages": "error",
    // eslint-plugin-astro's no-deprecated-astro-* rules. Astro removed these APIs,
    // so the type check also fails on them; this names the replacement.
    "no-restricted-properties": [
      "error",
      {
        object: "Astro",
        property: "canonicalURL",
        message: "Removed from Astro. Use `Astro.url`.",
      },
      {
        object: "Astro",
        property: "fetchContent",
        message:
          "Removed from Astro. Use `getCollection()` from astro:content.",
      },
      {
        object: "Astro",
        property: "resolve",
        message: "Removed from Astro. Import the asset instead.",
      },
    ],
    // eslint-plugin-astro's no-deprecated-getentrybyslug. It still type-checks, and
    // throws when it runs.
    "no-restricted-imports": [
      "error",
      {
        paths: [
          {
            name: "astro:content",
            importNames: ["getEntryBySlug"],
            message: "Deprecated: it throws at run time. Use `getEntry()`.",
          },
        ],
      },
    ],

    // Temporary during migration (TP-27): the preset's rules the existing code fails.
    // Each later commit turns one back on and fixes its findings, or records here
    // why it stays off.
    "typescript/array-type": "off",
    "import/no-unassigned-import": "off",
    "unicorn/no-array-sort": "off",
    curly: "off",
    "unicorn/prefer-number-properties": "off",
    "no-promise-executor-return": "off",
    "unicorn/prefer-string-replace-all": "off",
    "unicorn/prefer-string-raw": "off",
    "unicorn/prefer-import-meta-properties": "off",
    "typescript/no-non-null-assertion": "off",
    "typescript/use-unknown-in-catch-callback-variable": "off",
  },
  overrides: [
    ...(cloudflare.overrides ?? []),
    {
      // Astro gives each component the `Astro` global.
      files: ["**/*.astro"],
      globals: { Astro: "readonly" },
    },
    {
      // Command-line tools: printing is their output.
      files: ["scripts/**", "editor/**", "lint/**"],
      rules: { "no-console": "off" },
    },
    {
      // Temporary during migration (TP-27): the chart's error log in the browser.
      files: ["src/scripts/quality-layers.js"],
      rules: { "no-console": "off" },
    },
    {
      // node:test runs each top-level test() and subtest itself; awaiting the
      // promise it returns adds nothing (https://nodejs.org/api/test.html).
      files: ["tests/**"],
      rules: { "typescript/no-floating-promises": "off" },
    },
  ],
});
