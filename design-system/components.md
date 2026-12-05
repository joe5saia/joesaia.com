# Components

Components are Effect UI view functions under `design-system/components/` or established
site compositions under `src/components/`. Add a component only when a real page
needs the pattern or when it removes meaningful duplication.

## Inventory

| Component      | Location                                 | Status           | Purpose                                                          |
| -------------- | ---------------------------------------- | ---------------- | ---------------------------------------------------------------- |
| Button         | `design-system/components/primitives.ts` | Stable           | Navigation and actions in primary, secondary, and quiet variants |
| Badge          | `design-system/components/primitives.ts` | Stable           | Compact article metadata and tags                                |
| Eyebrow        | `design-system/components/primitives.ts` | Stable           | Section label in pixel type                                      |
| Divider        | `design-system/components/primitives.ts` | Stable           | Horizontal or vertical structural separation                     |
| Header         | `src/components/Header.astro`            | Site composition | Pixel ball, wordmark, and primary navigation                     |
| Footer         | `src/components/Footer.astro`            | Site composition | Links elsewhere: GitHub, LinkedIn, RSS, email                    |
| Post list      | `src/components/PostList.ts`             | Site composition | Dates and titles of posts, one per line                          |
| Field game     | `src/components/FieldGame.astro`         | Site composition | Symmetry Breaker, behind the ball on the home page               |
| Quality layers | `src/components/QualityLayers.astro`     | Content-specific | Interactive defect-rate model for one post                       |
| Survival chart | `src/components/SurvivalTo80Chart.astro` | Content-specific | Accessible data visualization with text/table equivalent         |

## Button

**Anatomy:** root → optional start icon → label → optional end icon → loading
indicator. The component emits an anchor when `href` is present and a native
button otherwise.

| Property        | Type                            | Default     | Notes                                               |
| --------------- | ------------------------------- | ----------- | --------------------------------------------------- |
| `href`          | `string`                        | —           | Emits an anchor; omit for an action button          |
| `variant`       | `primary \| secondary \| quiet` | `secondary` | Visual hierarchy, not semantic importance           |
| `size`          | `small \| medium`               | `medium`    | Both preserve an accessible target                  |
| `type`          | `button \| submit \| reset`     | `button`    | Native button only                                  |
| `disabled`      | `boolean`                       | `false`     | Removes anchor navigation or sets native `disabled` |
| `loading`       | `boolean`                       | `false`     | Disables activation and sets `aria-busy`            |
| `download`      | `boolean \| string`             | —           | Anchor only                                         |
| `target`, `rel` | `string`                        | —           | Anchor only; pair `_blank` with `noopener`          |
| `ariaLabel`     | `string`                        | —           | Use only when the visible label is insufficient     |

```ts
Button(
  h,
  { href: "mailto:joe5saia@gmail.com", variant: "primary" },
  "Email Joe",
);
Button(h, { type: "submit", loading: isSaving }, "Save changes");
```

Use primary once per decision group. Use secondary for adjacent alternatives and
quiet inside low-emphasis compositions. Do not use an anchor button for an
in-page action or a button for navigation.

## Badge

**Anatomy:** inline root → optional icon → label. Badges are static metadata, not
controls. They do not dismiss, float over another component, or accept click
handlers.

| Property | Type                | Default  |
| -------- | ------------------- | -------- |
| `tone`   | `accent \| neutral` | `accent` |
| `size`   | `small \| medium`   | `small`  |

An empty label renders nothing. If content becomes interactive, use a
button or link rather than expanding Badge's contract.

## Eyebrow

**Anatomy:** a text label in pixel type and the signal color. Source copy remains
sentence case; visual uppercase is CSS only. Keep it to one or two words: pixel
type is hard to read in a sentence.

| Property | Type                    | Default | Notes                                 |
| -------- | ----------------------- | ------- | ------------------------------------- |
| `as`     | `p \| span \| h2 \| h3` | `p`     | Use a heading when it names a section |
| `id`     | `string`                | —       | For `aria-labelledby`                 |

```ts
h.section
  .class("row")
  .attr("aria-labelledby", "work")
  .children(Eyebrow(h, { as: "h2", id: "work" }, "Work"), workHistory);
```

## Divider

Decorative by default. Set `decorative={false}` only when the separator conveys
structure that is not already represented by native sectioning elements. Use
`orientation="vertical"` only inside a layout with an explicit block size.

## Composition examples

- Page introduction: an `h1` with `.heading`, then optional `.copy`.
- Labeled section: `.row` with an Eyebrow heading on the left and content on the
  right, as on the About page.
- Decision group: one primary Button + zero or more secondary Buttons.
- Post archive: PostList; the list supplies group semantics.
- Project card: screenshot, name, type, description, highlights, and text links.
  It lives in `src/pages/projects/index.astro` because no other page uses it.
- Post metadata: Badge list inside a semantic list when there are multiple
  tags.

The private `/design-system/` route is the supported visual sandbox for tokens,
component variants, states, and responsive behavior.

## When not to build a component

Use native HTML for lists, images, links, headings, and sectioning. The portfolio
does not currently need application controls such as calendars, modals, tabs,
toasts, or form fields. Their checklist entries are `n/a`, not unfinished
promises. Promote a pattern only after a real feature establishes its content,
state, and accessibility requirements.
