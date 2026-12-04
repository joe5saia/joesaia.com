# Changelog

All notable design-system changes are recorded here.

## 2.0.0 — 2026-12-04

A new visual language. See
[decision 0002](decisions/0002-game-palette-and-one-column.md).

### Changed

- Palette: the flat colors of Symmetry Breaker replace ink, bone, copper, and
  amber. `--color-accent` is now the interactive color; `--color-accent-hover`
  is its hover state.
- Type: IBM Plex Mono for the interface, IBM Plex Sans for post prose, and
  Press Start 2P for labels, served from `public/fonts/`. `--font-display` and
  `--font-body` are both the monospace stack.
- Layout: one 48.75rem column (`--page-width`) for every page, and a 41rem
  reading measure.
- Button, Badge, and Eyebrow restyled. Eyebrow is set in pixel type and takes
  `as` and `id`.
- The visual catalog and `/brand-assets/` are rebuilt in the new language.

### Added

- `--color-signal`, `--color-edge`, `--font-prose`, `--font-pixel`,
  `--text-title`, `--text-prose`, `--tracking-heading`, `--duration-blink`, and
  `--duration-hop`.
- The home page's pixel ball hops every few seconds and lifts under a pointer,
  to show that it can be pressed.
- `.row` in `global.css`: a section with its label on the left.

### Removed

- The short alias tokens (`--ink`, `--bone`, `--copper`, `--mist`, and similar),
  both shadow tokens, the serif display stack, `--content-width`,
  `--text-display`, `--text-lead`, `--duration-fast`, `--duration-medium`,
  `--duration-ambient`, the easing tokens, and every z-index token except
  `--z-skip-link`.
- Eyebrow's `index` prop, and BaseLayout's `wide` and `image` props.
- The PostCard and ProofBar compositions. PostList replaces PostCard.

### Migration

Replace a removed alias with its semantic token, a shadow with a
`--color-border` line, and `<Eyebrow index>` with `<Eyebrow>`.

## 1.0.0 — 2026-08-27

### Added

- Production token source for color, typography, spacing, layout, shape,
  elevation, z-index, focus, and motion.
- Reusable Button, Badge, Eyebrow, and Divider Astro primitives.
- Visual catalog covering foundations and representative component states.
- Design language, content, accessibility, component, contribution, release,
  browser-support, and decision guidance.
- Exhaustive audit of designsystemchecklist.com's 230 checklist items.

### Changed

- Consolidated duplicated homepage and global tokens without changing the
  intended visual language.
