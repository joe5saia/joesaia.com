# Content and design language

## Vision

Present Joe Saia as a technically rigorous, wide-ranging engineering leader who
can move between systems, organizations, and ideas. The site says who he is in
one sentence, then shows the writing and the work. It should feel considered and
specific rather than promotional.

## Voice

| Attribute | Use                                                        | Avoid                                          |
| --------- | ---------------------------------------------------------- | ---------------------------------------------- |
| Direct    | State the point early and use concrete nouns and verbs.    | Long throat-clearing introductions.            |
| Grounded  | Name the environment, constraint, or measured result.      | Hype, superlatives, and trend language.        |
| Curious   | Acknowledge uncertainty and show the model behind a claim. | False certainty or performative contrarianism. |
| Personal  | First person is appropriate for experience and opinion.    | Corporate “we” for an individual portfolio.    |
| Calm      | Sentence case, measured punctuation, no emoji.             | Exclamation-heavy marketing copy.              |

## Terminology

Use the same term for the same concept.

- **Engineering leader and PhD economist** is the primary role description.
- **blog** is the navigation label for the post collection; **Writing** is its
  page heading and URL. An entry is a **post**.
- **Résumé** is the label for the PDF; use **resume** only in URLs and file
  names.
- **AI-augmented development** describes tools assisting people. Use
  **autonomous** only when the system actually acts without step-by-step input.
- **Team** means people with an operating relationship, not an audience or
  collection of tools.
- Prefer **build**, **lead**, **measure**, **learn**, and **ship** over vague verbs
  such as **leverage**, **transform**, or **revolutionize**.

## Interface writing

- Put the action first: “Email Joe,” “Browse writing,” “Return home.”
- Navigation labels are one lowercase word.
- Headings use sentence case in source and have no final period. Page and
  section headings are uppercase through CSS.
- Eyebrows are uppercase through CSS; write their source text in sentence case.
- Link text must describe the destination without relying on an adjacent icon.
- Dates use an unambiguous abbreviated month: “Aug 27, 2026.”
- Numerals are appropriate for metrics and for the dates in a work history.
- The game's text may use physics terms without defining them; the rest of the
  site may not.

## Microcopy

- **Empty state:** say what is absent, then the next useful action. Example:
  “No posts yet. Check back soon.”
- **Error:** identify what happened in plain language and offer a recovery path.
  The 404 page is the reference treatment.
- **Download:** include the format in the visible label; do not rely on an icon.
- **External navigation:** name the destination, such as a host name or “App
  Store.” Do not add an arrow.
- **Loading:** preserve the action label, set `aria-busy="true"`, and expose the
  state with assistive text rather than replacing the button with an unlabeled
  spinner.
- **Disabled:** prefer explaining why an action is unavailable near the control.
  Do not use disabled links in editorial content.

## Internationalisation

The site is currently English (`en-US`) only. Components must not embed words in
CSS or icons, and dates should be formatted through `Intl`/`toLocaleDateString`
with an explicit locale and time zone. Bidirectional layout and translated copy
are not current product requirements; they must be assessed before adding a
second locale.

## Brand assets

- Wordmark: the text “Joe Saia” in the monospace stack, uppercase and tracked.
- Mark: the pixel ball from Symmetry Breaker, `public/favicon.svg`; do not
  recolor it, round it, or scale it to a fractional pixel.
- Social card: `public/social-card.png`, 1200 × 630: the name over the ball on a
  double-well potential. Its text is centered so a square crop keeps the name.
- Project screenshots live in `src/assets/projects/`; post art lives with its
  post under `src/content/writing/`.

Use the private `/brand-assets/` route to review production assets at target
sizes. New assets need descriptive file names, intrinsic dimensions, useful alt
text, and documented ownership or licensing.
