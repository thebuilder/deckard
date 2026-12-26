# Ledger theme

A printed report. The sheet is warm paper in light mode and warm near-black in
dark mode. A double rule closes every heading, figures are set as totals at the
foot of a ruled column, corners are square, and there are no shadows. The accent is oxblood on paper and a lighter red in dark mode.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.ledger-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Source Serif 4 for headings, Public Sans for body, IBM Plex Mono for times,
table figures, and code. `theme.css` loads the files from `../fonts/`, so no
font host is called. The licenses are SIL OFL 1.1, next to the files:
`source-serif-4.OFL.txt`, `public-sans.OFL.txt`, `ibm-plex-mono.OFL.txt`.

Headings, figures, and quotations are in the serif. A quotation is italic, and
so is the slide title in the header.

| Token                      | Used by                                 |
| -------------------------- | --------------------------------------- |
| `--slide-title-size`       | hero, breaker, and statement text       |
| `--slide-heading-size`     | the `h1` on a content slide             |
| `--slide-subheading-size`  | an `h2` inside a slide body             |
| `--slide-lead-size`        | the sentence under a headline           |
| `--slide-body-size`        | list, paragraph, and card copy          |
| `--slide-code-size`        | the type inside a `CodeBlock`           |
| `--slide-support-size`     | captions, table rows, and hero meta     |
| `--slide-label-size`       | the smallest text, including the header |
| `--slide-figure-size`      | the figure in a `StatGrid`              |
| `--slide-figure-unit-size` | the unit beside it                      |

Sizes are set for the 1920x1080 canvas, where `1rem` is 16 canvas pixels.

## Backgrounds

- `default`: the flat sheet.
- `grid`: ruled paper with a margin rule down the left in `--slide-margin-rule`.
- `spotlight`: the card color, edge to edge.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- An opener has a double rule across the top. A divider and a statement have one
  above and one below.
- In a `StatGrid` the caption heads the column. The figure stands at its foot,
  under a single rule and over a double one. A meter sits above the figure.
- `CardGrid` and `FeatureGrid` cells share their rules, and the accent card has a
  tint.
- The highlighted row of a `DataTable` is a total: bold, under a single rule and
  over a double one.
- `BulletList` markers are short oxblood rules.
- A quotation opens with a hanging quotation mark.
- Completed `Timeline` markers are heavier than the ones still ahead.

## Header and footer

A rule closes the header. The slide number is centered in the footer, and this
theme draws no progress bar. `--slide-chrome-size` and `--slide-chrome-foreground` set the size
and color.

## Tokens only this theme has

- `--ledger-double`: the double rule, as a `border` value.
- `--slide-margin-rule`: the vertical rule on `grid`.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.ledger-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
