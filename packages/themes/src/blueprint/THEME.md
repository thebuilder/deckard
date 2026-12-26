# Blueprint theme

A technical drawing. Dark mode is a prussian blue sheet drawn in near-white, and
light mode is the same drawing in blue on white. A border with zone marks runs
round every slide, the header and footer are strips of cells inside it, and faint
division lines run behind the content. Corners are square and cards share their borders like cells in a
drawing. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.blueprint-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Chivo for headings and body, Azeret Mono for times, table figures, and code.
`theme.css` loads the files from `../fonts/`, so no font host is called. The
licenses are SIL OFL 1.1, next to the files: `chivo.OFL.txt`,
`azeret-mono.OFL.txt`.

Headings are tracked tight at a semibold weight. Body copy is regular.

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

- `default`: the sheet with its border and division lines.
- `grid`: the division lines plus the small cells between them, in
  `--slide-grid-major` and `--slide-grid-color`.
- `spotlight`: the card color with the same border and lines.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing, the border included.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- `CardGrid` and `FeatureGrid` close the gap between cards to a drawn line.
- The accent card takes a stroke along its top edge.
- The meta row of a hero is a title block of ruled cells in the corner.
- A dimension line spans the column over each figure in a `StatGrid`.
- A `Timeline` is a line with a circle for each step, filled once the step is
  done.
- A `BulletList` opens on a full-strength rule.

## Header and footer

The deck name, the header meta, and the slide number each have a cell. Progress
runs along the top edge of the footer. `--slide-chrome-size` and `--slide-chrome-foreground`
set the size and color.

## Tokens only this theme has

- `--blueprint-margin`: the space outside the border.
- `--blueprint-line`: the border, the zone marks, and the cells of the header and
  footer.
- `--slide-grid-major`: the division lines.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.blueprint-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
