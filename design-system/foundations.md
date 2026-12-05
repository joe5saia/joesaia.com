# Foundations

## Accessibility baseline

The target is WCAG 2.2 AA for authored pages and components.

- Use semantic HTML and preserve a logical heading order.
- All interactive elements must be usable with a keyboard and expose a visible
  gold focus outline.
- Do not communicate state by color alone. Pair color with text, structure, or
  a native state.
- Body copy should remain readable at 200% zoom and layouts must reflow at a
  320 CSS-pixel viewport without horizontal page scrolling.
- Decorative SVG and glyphs use `aria-hidden="true"`. Informative graphics need
  a text alternative; complex charts also need an equivalent table or summary.
- Motion must honor `prefers-reduced-motion: reduce`.
- Buttons are at least 44 CSS pixels tall. Inline text links are exempt. The
  pixel ball that opens the game is 24 × 24, the AA minimum, because it is meant
  to be found rather than offered.

## Color

The palette is the palette of Symmetry Breaker, the game on the home page. Every
color is flat: no gradients, shadows, or transparency. The site is dark-only; a
light theme is a product decision, not an automatic token inversion.

| Role           | Token                     | Value     | From the game | Use                                      |
| -------------- | ------------------------- | --------- | ------------- | ---------------------------------------- |
| Canvas         | `--color-surface`         | `#0d0d17` | Sky           | Page background                          |
| Raised         | `--color-surface-raised`  | `#16162a` | —             | Code, cards without an image, chart beds |
| Overlay        | `--color-surface-overlay` | `#2a2466` | Ground        | Text selection; the game's ground        |
| Hairline       | `--color-border`          | `#26263a` | —             | Passive dividers                         |
| Strong line    | `--color-border-hover`    | `#4b4b6e` | Stars         | Control and image borders                |
| Primary text   | `--color-text-primary`    | `#e4e4f0` | HUD           | Headings, links in lists, body text      |
| Secondary text | `--color-text-secondary`  | `#b4b4cc` | —             | Supporting copy and post prose           |
| Muted text     | `--color-text-muted`      | `#8a8aa8` | —             | Dates, metadata, quiet links             |
| Accent         | `--color-accent`          | `#f8b800` | Ball          | Links, focus, the primary action         |
| Accent hover   | `--color-accent-hover`    | `#ffd24a` | —             | Hover on an accent                       |
| Signal         | `--color-signal`          | `#58f898` | Flag          | Section labels                           |
| Edge           | `--color-edge`            | `#6844fc` | Lit rim       | Decoration only: quote rules             |

`--color-text-heading` equals primary text. `--color-accent-subtle` (`#2b2512`)
is a gold-tinted surface that only the post editor uses.

Contrast against the `#0d0d17` canvas: primary text 15.32:1, secondary 9.51:1,
muted 5.78:1, accent 10.90:1, accent hover 13.40:1, signal 14.07:1. Canvas on
accent, the primary button, is also 10.90:1. On the raised surface muted text is
5.31:1. These pairings meet WCAG AA for normal text. Edge is 3.52:1 and the two
line colors are lower; none of them carries text or meaning alone.

### Color rules

- Gold means the reader can act: a link in a sentence, a focus outline, hover,
  the one primary button.
- Green labels a section, in pixel type. It is not a success state.
- Edge purple never colors text.
- Muted text is for metadata. Do not set it on the overlay surface, where it is
  4.07:1. Prefer secondary text for paragraphs.
- Never use an accent as a large background field.
- Error, success, and warning colors do not exist because the site has no
  validation or system-feedback UI. Add them only with a real use case and
  contrast evidence.
- Charts interpolate between existing tokens; they do not add hues.

## Typography

Three families, served from `public/fonts/` beside their licenses (SIL Open Font
License). Each face uses `font-display: swap`, and `BaseLayout` preloads the
interface weight.

| Role      | Family         | Token            | Notes                                   |
| --------- | -------------- | ---------------- | --------------------------------------- |
| Interface | IBM Plex Mono  | `--font-body`    | Everything outside a post; 400 and 500  |
| Headings  | IBM Plex Mono  | `--font-display` | Weight 500                              |
| Prose     | IBM Plex Sans  | `--font-prose`   | The body of a post; 400 and 600         |
| Label     | Press Start 2P | `--font-pixel`   | Eyebrows and the game; never a sentence |
| Code      | IBM Plex Mono  | `--font-mono`    | Inline and block code                   |

Interface text is 0.9375rem (`--text-body`) at line-height 1.7. A page or section
heading is the same size, uppercase, tracked 0.1em (`.heading`); only a post's
title is larger (`--text-title`). Post prose is 1.0625rem at line-height 1.75,
within `--reading-width` (41rem). Pixel labels are 0.625rem and uppercase.

## Layout

- **Unit:** `rem` for type and spacing; `ch` for measures of monospace text;
  pixels only for hairlines, the ball, and the game's canvas.
- **Spacing:** a four-pixel base scale (`--space-1` through `--space-8`).
- **Column:** every page sits in one column, `--page-width` (48.75rem), with a
  1.5rem gutter that narrows to 1.25rem below 30rem. There is no wide layout.
- **Rows:** `.row` puts a section's label in an 8rem column to the left of its
  content. The projects page uses a two-column grid of cards.
- **Breakpoints:** 40rem, where rows and the project grid become one column;
  32rem, where a post's date moves above its title. Add a breakpoint only where
  content fails, not for a named device.

## Shape, borders, and elevation

Corners are square. There are no shadows. Hierarchy comes from spacing, a step
from the canvas to the raised surface, and one-pixel lines: `--color-border`
between sections, `--color-border-hover` around controls and images.

Nothing stacks except the skip link (`--z-skip-link`).

## Motion

States change at once: no transitions or easing. Motion moves in steps, like a
sprite, and only two things move outside the game:

- A loading button shows a block that blinks every `--duration-blink` (800ms),
  in two steps, like a terminal cursor.
- The pixel ball on the home page, which opens the game, hops once every
  `--duration-hop` (4s) until the game is open: up two sprite pixels and back,
  one sprite pixel per frame. Under a pointer it turns `--color-accent-hover`
  and lifts one sprite pixel; a press sets it down. It is the only element that
  moves on hover, because it is the only control that does not look like one.

The game moves only once the reader has opened it, and in the same steps: the
ground reshapes from one field to the next, a push throws dust, a wall or a
failed attempt shakes the picture one pixel, and the stars fly apart while space
inflates. Reduced motion stops the hop and the blink, and in the game everything
but the field itself.

## Iconography and imagery

The interface has no icon set. Two marks have reserved meanings:

| Mark           | Meaning                                     | Keywords                |
| -------------- | ------------------------------------------- | ----------------------- |
| The pixel ball | The site's mark; on the home page, the game | logo, ball, field, play |
| `<`            | Back to the list a page belongs to          | back, previous, up      |

The ball is a 7 × 7 pixel sprite (`src/game/ball.ts`) drawn as SVG rectangles
with `shape-rendering="crispEdges"`, at a whole number of screen pixels per
sprite pixel. The favicon pads it to an 11 × 11 grid. Glyphs inherit text color
and are hidden from assistive technology when adjacent text gives the same
meaning. Links name their destination in words rather than with an arrow.

Images require accurate `alt`, intrinsic `width` and `height`, and an aspect ratio
that matches the file. Decorative images use empty alt text. Project screenshots
go through Astro's image pipeline and sit in a one-pixel border, cropped to
16:10 from the top. Brand assets are reviewed on the private `/brand-assets/`
route.
