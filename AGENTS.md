# AGENTS.md

## Project Overview

Static portfolio site with blog, built with [Astro](https://astro.build) and [Tailwind CSS v4](https://tailwindcss.com). Deploys to Cloudflare Pages. A small physics game, Symmetry Breaker, opens from the pixel ball in the home page's header; the site's palette is the game's.

## Commands

```bash
task install        # Install npm dependencies
task dev            # Start dev server (http://localhost:4321)
task build          # Build for production (output: dist/)
task preview        # Preview production build locally
task test           # Run unit tests (node --test)
task post TITLE="My Title" SUMMARY="A summary"  # Scaffold a new blog post
task clean          # Remove build artifacts (dist/, .astro/)
task deploy         # Build and deploy to Cloudflare Pages
task fmt            # Format with oxfmt (task fmt:check fails on unformatted files)
task lint           # oxlint, type-aware, warnings fail; plus the Astro template rules
task lint:fix       # Apply oxlint's automatic fixes
task typecheck      # astro sync, then tsc 7.1 and tsrs on .ts and .astro files
task check          # fmt:check, lint, typecheck and test: what CI runs before the build
```

- Run `task check` and `task build` before a push.
- oxlint panics in `oxc_allocator` without `vm.overcommit_memory=1` on a small machine. `.agents/resume` sets it in orbs and the workflow sets it in CI; elsewhere run `sudo sysctl -w vm.overcommit_memory=1`.

## Project Structure

```
design-system/      # tokens.css, primitives (Button, Badge, Eyebrow, Divider), docs, Showcase.astro
src/
  assets/projects/  # Project screenshots
  components/       # Header, Footer, PostList, FieldGame, QualityLayers, SurvivalTo80Chart
  content/
    writing/        # Blog posts as Markdown (YYYY-MM-DD-slug.md)
    projects/       # Project entries as Markdown
  content.config.ts # Content collection schemas (writing, projects)
  game/             # Symmetry Breaker: stages.ts (physics, no DOM), field-game.ts, sound.ts, ball.ts
  layouts/          # BaseLayout.astro, PostLayout.astro
  lib/posts.ts      # getPosts (published, newest first) and formatDate
  pages/            # File-based routing (/, /writing/, /projects/, /about/; private /design-system/, /brand-assets/)
  styles/           # global.css with Tailwind v4 (@import "tailwindcss")
lint/               # Astro lint rules: oxlint JS plugin and template checker
scripts/
  create-post.mjs   # CLI helper to scaffold new blog posts
tests/              # node:test unit tests: game physics, design tokens, lint rules, editor, create-post
public/             # Static assets (fonts, resume PDF, favicon.svg, social-card.png, _redirects, robots.txt)
```

- `/resume/` and `/contact/` redirect to `/about/` through `public/_redirects`.
- `public/social-card.png` is a screenshot of `design-system/social-card.html`, which says how to render it.

## Content Collections

### Writing (`src/content/writing/`)

Frontmatter schema:

```yaml
title: string (required)
date: date (required)
summary: string (required)
tags: string[] (optional)
featured: boolean (optional, default: false)
canonical: string (optional)
```

### Projects (`src/content/projects/`)

Frontmatter schema:

```yaml
name: string (required)
type: string (required)
stack: string[] (required)
highlights: string[] (required)
order: number (optional; position on /projects/, and an entry without it is not listed)
featured: boolean (optional, default: false; also shown on the home page)
image: path (optional; a screenshot in src/assets/projects/)
imageAlt: string (optional)
website: url (optional)
appStore: url (optional)
repo: url (optional)
```

The Markdown body is the card's description.

## Blog Editor and Draft Review

Joe writes every post himself. On posts, Amp copy-edits and comments; it does not write or rewrite prose. Unpublished posts have `draft: true` in their frontmatter.

- `editor/server.mjs` is a small editor for `src/content/writing/`. In an orb it runs as the `editor` service in `.amp/services.yaml` (`amp orb services ensure`); locally, `task editor`.
- To review a post, do not edit the post file. Write notes to `.amp/blog-review/<post file name without .md>.json`, which the editor shows beside the post within a few seconds. The file is a JSON array; append to it and keep earlier entries:

  ```json
  [
    {
      "id": "3",
      "quote": "The odds is that",
      "suggestion": "The odds are that",
      "note": "Subject-verb agreement."
    },
    {
      "id": "4",
      "quote": "a claim that needs support",
      "note": "Is there an example you could point to?"
    }
  ]
  ```

  - `id`: unique within the file.
  - `quote`: exact text copied from the post, long enough to occur only once. The editor finds the note's place by this text.
  - `suggestion` (optional): replacement for `quote`, for copy edits such as spelling, grammar, punctuation, and typos. Joe applies or dismisses each one.
  - `note` (optional): the reason for a suggestion, or a comment or question with no suggestion.
  - `status`: set by the editor to `applied` or `dismissed` once Joe acts. Do not suggest a dismissed change again.
  - `replies` (optional): the conversation on a note, oldest first, as `{ "author": "Joe" | "Amp", "text": "...", "at": "<ISO time>" }`. Joe adds his from the editor's **Reply** button. When a note's last reply is Joe's, answer it by appending an `Amp` reply to that note's `replies`, keeping the earlier ones. If Joe's reply asks for a different edit, change that note's `suggestion` too.

- Joe can create a post from the editor's **New post** button, which writes a frontmatter-only draft (`POST /api/posts`). Otherwise scaffold posts with `task post`, then add `draft: true` until Joe publishes. Publishing means setting `draft: false` (or removing it) and committing, only when Joe asks.

## Code Conventions

- Build site views with Effect UI's HTML builders and `src/lib/render-view.ts`. Use Astro for routes, document metadata, Markdown, images and client script entries. The pinned Effect UI snapshot's API guide is `node_modules/@effect/ui/AGENTS.md`.
- Tailwind v4 for styling; no separate CSS files except global.css
- TypeScript strict mode enabled (`astro/tsconfigs/strict`), plus `noUnusedLocals` and `noUnusedParameters`
- Format with oxfmt (`.oxfmtrc.json`); posts in `src/content/writing/` are not formatted, because Joe writes them
- Keep components minimal; avoid unnecessary abstractions
- Content in Markdown with YAML frontmatter
- Unit tests use Node.js built-in test runner (`node:test` + `node:assert/strict`)

## Type checking

- `task typecheck` runs `astro sync` (which writes the gitignored `.astro/` types), then `tsc` and `tsrs` with `-p tsconfig.check.json --runExternalCode`.
- `typescript` is pinned to `7.1.1-rc`, exactly. TypeScript 7.1 type-checks `.astro` files through the content mapper `@astrojs/ts-content-mapper`, which `tsconfig.check.json` names; `astro check` does not run on TypeScript 7. `--runExternalCode` lets tsc run the mapper from `node_modules`.
- The mapper is only in `tsconfig.check.json`, not `tsconfig.json`: oxlint's type-aware backend (tsrs-lint) has no `--runExternalCode` and rejects a tsconfig that names a mapper.
- tsrs is the Rust port of tsc. Both must pass until tsrs is stable; its version matches TypeScript's major and minor (`7.1.0-rc.N`), and `tsrs --version` names the TypeScript release it ports (now `7.1.1-rc`).

## Lint rules

`oxlint.config.ts` spreads `@cloudflare/oxlint-config`, turns on oxlint's correctness (error) and suspicious (warn) categories, and `--deny-warnings` makes each warning fail. Put each exception in `oxlint.config.ts` for a path, with its reason; do not disable a rule in a comment. The rules marked "Temporary during migration" are preset rules the existing code fails; turn each back on with its fixes, one commit per rule.

Astro rules, ported from eslint-plugin-astro's recommended config (tests: `tests/astro-lint-rules.test.mjs`):

- `astro/no-exports-from-components` (`lint/astro-plugin.mjs`): a value export from an `.astro` file other than `getStaticPaths`, `partial` and `prerender`.
- `astro/no-prerender-export-outside-pages` (`lint/astro-plugin.mjs`): `export const prerender` in an `.astro` file outside `pages/`.
- `no-restricted-properties`: `Astro.canonicalURL`, `Astro.fetchContent` and `Astro.resolve`, which Astro removed.
- `no-restricted-imports`: `getEntryBySlug` from `astro:content`, which throws at run time.
- `lint/astro-templates.mjs`, run by `task lint`, because oxlint gives a JS plugin only the frontmatter and `<script>`s of an `.astro` file:
  - `missing-client-only-directive-value`: `client:only` without a framework name.
  - `no-conflict-set-directives`: `set:html` or `set:text` on an element that has children.
  - `no-unused-define-vars-in-style`: a `define:vars` variable that the `<style>` never reads.

No lint rule sees the template's expressions, so oxlint's `no-unused-vars` misses a frontmatter variable that only the template uses. `noUnusedLocals` in tsc covers it, because tsc sees the template through the mapper.

## Design Principles

`design-system/` is the source of truth; read `foundations.md` before a visual change.

- The palette is the game's, and every color is flat: no gradients, shadows, transparency, or rounded corners
- One monospace column, 48.75rem wide (`--page-width`), for every page; post prose is IBM Plex Sans within 41rem
- Gold (`--color-accent`) for links, focus, and the one primary action; green pixel type (`Eyebrow`) for section labels
- Mobile-first responsive design
- WCAG-friendly contrast and semantic HTML
