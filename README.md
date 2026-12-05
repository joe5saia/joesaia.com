# Joe Saia — Portfolio & Blog

Joe Saia's personal site: a one-line pitch, a blog, projects, and a short About page, in one monospace column. A small physics game, Symmetry Breaker, sits behind the pixel ball next to the name on the home page, and the site takes its colors from it.

[Effect UI](https://ui.effect.website/) renders the views to static HTML. [Astro](https://astro.build) supplies file-based routes, blog Markdown, optimized images and feeds; [Tailwind CSS v4](https://tailwindcss.com) supplies styles. The browser loads no Effect UI runtime. The canvas game and the Rust/WASM calculator keep their existing browser controls. Deploys to [Cloudflare Pages](https://pages.cloudflare.com).

## Quick Start

```bash
task install
task dev
```

Open [http://localhost:4321](http://localhost:4321)

## Commands

| Command                                                     | Action                                      |
| :---------------------------------------------------------- | :------------------------------------------ |
| `task install`                                              | Install npm dependencies                    |
| `task dev`                                                  | Start dev server                            |
| `task build`                                                | Build for production (`dist/`)              |
| `task preview`                                              | Preview production build locally            |
| `task test`                                                 | Run unit tests                              |
| `task post TITLE="Post Title" SUMMARY="Brief description."` | Scaffold a new blog post                    |
| `task clean`                                                | Remove build artifacts (`dist/`, `.astro/`) |
| `task deploy`                                               | Build and deploy to Cloudflare Pages        |
| `task fmt`                                                  | Format with oxfmt                           |
| `task lint`                                                 | Lint with oxlint and the Astro rules        |
| `task typecheck`                                            | Type-check `.ts` and `.astro` with tsc 7.1  |
| `task check`                                                | Format check, lint, type check, unit tests  |

Task commands are defined in `Taskfile.yml`.

## Project Structure

```
design-system/      # Tokens, primitives (Button, Badge, Eyebrow, Divider), and their docs
src/
  assets/           # Project screenshots
  components/       # Header, Footer, PostList, FieldGame, and two post charts
  content/
    writing/        # Blog posts (Markdown, YYYY-MM-DD-slug.md)
    projects/       # Project entries; one with an `order` is listed on /projects/
  content.config.ts # Content collection schemas (writing, projects)
  game/             # Symmetry Breaker: stages and physics, the <field-game> element, sound
  layouts/          # BaseLayout, PostLayout
  lib/              # posts.ts: published posts and date formatting
  pages/            # Routes: /, /writing/, /projects/, /about/
  styles/           # global.css (Tailwind v4, fonts, base styles)
scripts/
  create-post.mjs   # CLI helper to scaffold new blog posts
tests/              # Unit tests (node --test)
public/             # Fonts, resume PDF, favicon.svg, social card, _redirects, robots.txt
```

## Adding Content

### New blog post

Use the scaffolding script:

```bash
task post TITLE="Post Title" SUMMARY="Brief description."
```

Or create `src/content/writing/YYYY-MM-DD-slug.md` manually:

```yaml
---
title: "Post Title"
date: 2025-01-15
summary: "Brief description."
tags: ["Tag1", "Tag2"]
featured: true
---
Post content here...
```

### Editing posts

`task editor` starts a small editor at [http://localhost:4322](http://localhost:4322) for the posts in `src/content/writing/`. It lists drafts (`draft: true`) first, saves the Markdown file as is, and shows review notes from `.amp/blog-review/` that you can apply or dismiss. **New post** asks for a title and summary and creates `YYYY-MM-DD-slug.md` as a draft with frontmatter only, the same way `task post` names and dates it, then opens it. In an Amp orb it runs as the `editor` service.

## Deployment

Configured for Cloudflare Pages:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Production branch:** `main`

## License

MIT

## GitHub Actions resource policy — October 26, 2026

Actions is deployment-only: `ci.yml` and the duplicate tests in `deploy-pages.yml`
are removed. Main pushes and existing manual deployment remain; Astro builds `dist`
once for Pages. Deployments now serialize without cancelling active uploads and have
a 15-minute limit. Test sources remain: run `task test`, `task lint`, and `task build`
locally or in an Amp orb before shipping, not in Actions.

No deployment or paid cloud validation was triggered by the audit. On November 1 or
later, after release authorization, verify the exact revision's Pages upload and
public site; this remains deferred, not scheduled. An administrator must inspect
classic branch protection before adoption because the audit token cannot read it;
do not leave a required `build-and-test` check orphaned or bypass security settings.
