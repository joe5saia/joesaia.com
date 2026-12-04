# 0002: Take the palette from the game, and use one column

- Status: accepted
- Date: 2026-12-04

## Context

Joe asked for a clean, minimalist redesign that sells him, with a hidden
NES-style physics game on the home page, a color scheme based on the game, and
flat colors. He chose a single monospace column in the manner of gricha.dev,
with labeled rows for the About page and screenshot cards for projects.

## Decision

Replace the 1.0 visual language. Every color token comes from Symmetry Breaker:
its sky, ground, stars, ball, and flag. Colors are flat, corners square, and
there are no shadows or transitions. Every page sits in one 48.75rem column set
in IBM Plex Mono; post prose is IBM Plex Sans; section labels use the game's
pixel type. Fonts are served from `public/fonts/` rather than added as
dependencies.

Decision 0001 still holds: the system stays site-scoped.

## Consequences

The site is quicker to read and has one obvious identity. Tokens for shadows,
easing, wide layouts, and the serif stack are gone, so a page that wants them
must argue for a new token. Three webfont families now load, where 1.0 used
system fonts. A change to the game's palette is a change to the site's.
