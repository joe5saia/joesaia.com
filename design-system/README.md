# Joe Saia design system

The production design language for [joesaia.com](https://joesaia.com): one
monospace column in the flat colors of Symmetry Breaker, the game behind the
pixel ball on the home page. The system holds the site's tokens, components,
content rules, and maintenance practices.

## Start here

1. Read [foundations.md](foundations.md) before making visual changes.
2. Read [content.md](content.md) before writing interface copy.
3. Reuse a component from [components/](components/) before adding a new pattern.
4. Follow [maintenance.md](maintenance.md) when changing the system.
5. Use [CHECKLIST.md](CHECKLIST.md) to understand coverage and deliberate gaps.

The private `/design-system/` route renders the visual catalog. It is excluded
from search indexing and the sitemap.

## Structure

```text
design-system/
├── README.md                 # Entry point and scope
├── tokens.css                # Production token source of truth
├── foundations.md            # Color, type, layout, motion, icons, accessibility
├── content.md                # Voice, terminology, writing, and microcopy
├── components.md             # Inventory, usage, anatomy, and contracts
├── maintenance.md            # Contribution, support, release, and browser policy
├── CHECKLIST.md              # Exhaustive designsystemchecklist.com audit
├── CHANGELOG.md              # User-visible system changes
├── Showcase.astro            # Private visual catalog
├── components/               # Reusable Effect UI view functions
├── decisions/                # Lightweight architecture decision records
└── templates/                # Change and feature proposal templates
```

## Principles

### The game sets the palette

Every color comes from Symmetry Breaker: its sky, ground, stars, ball, and flag.
A color the game does not have needs a reason to exist.

### Flat

No gradients, shadows, transparency, or rounded corners. Hierarchy comes from
type, spacing, a surface step, and one-pixel lines.

### One column

Every page sits in the same 48.75rem column, with the same header and footer.
A page that needs more width needs less content.

### One signal at a time

Gold identifies what the reader can act on: links, focus, and the one primary
action. Green labels sections. Do not introduce another accent color to solve a
local problem.

### Native semantics first

Use the correct HTML element before adding ARIA. Keyboard access, visible focus,
readable contrast, reduced motion, and reflow are requirements, not enhancements.

### Add only what the product needs

This is a portfolio, not a general-purpose application framework. A documented
native pattern is preferable to an unused component. The checklist's broad UI
inventory is audited, but irrelevant components are explicitly marked `n/a`.

## Using tokens

`src/styles/global.css` imports `tokens.css`, and `BaseLayout` imports
`global.css`, so every page receives the system.

```css
.example {
  border: var(--line-width) solid var(--color-border);
  color: var(--color-text-secondary);
  font-family: var(--font-body);
}

.example:hover {
  color: var(--color-accent);
}
```

Use the semantic names such as `--color-text-secondary`. The `--ds-*` values in
the first block of `tokens.css` are private inputs for the semantic tokens and
for Tailwind's theme.

## Status

Version: **2.0.0**  
Owner: **Joe Saia**  
Support: repository issues and pull-request discussion  
Target: current and previous major versions of Chrome, Safari, Firefox, and Edge

The system follows semantic versioning conceptually. Because it ships with the
site rather than as a package, releases are recorded in this directory's
[CHANGELOG.md](CHANGELOG.md) and land with the site release that consumes them.
