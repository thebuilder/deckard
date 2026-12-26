# Atelier theme

A printed poster. The sheet is warm paper in light mode and warm black in dark
mode. Corners are square, there are no shadows, and one heavy stroke width,
`--slide-poster-rule`, draws every rule: under the header, over the footer, above
each column, and around a panel. The accent is a signal red.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.atelier-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Archivo for headings and body, Space Mono for figures in a table, times, and
code. `theme.css` loads the files from `../fonts/`, so no font host is called.
The licenses are SIL OFL 1.1, next to the files: `archivo.OFL.txt`,
`space-mono.OFL.txt`.

`h1`, `h2`, and the line on a `StatementSlide` are set in capitals at the heaviest
weight. Card titles, column titles, quotations, and figures keep the case they
are written in, so a component name or a unit stays readable.

Capitals run wide. A long headline wraps to an extra line here before it does in
another theme, so run `deckard check-overflow` after writing one.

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
- `grid`: a square grid in `--slide-grid-color`.
- `spotlight`: the card color, edge to edge.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- `BulletList` markers are red squares.
- The accent card in a `CardGrid` and the highlighted row of a `DataTable` fill
  with the accent, and their text takes `--primary-foreground`.
- A quotation opens with a hanging quotation mark.

## Header and footer

Both strips carry the poster rule. The deck name is in the accent, and progress
is a bar of the same weight along the bottom edge. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color.

## Tokens only this theme has

- `--slide-poster-rule`: the width of every rule and of the progress bar.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.atelier-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
