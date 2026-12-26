# Noir theme

Black and champagne. A thin frame runs round every slide, everything inside it is
centered, and headlines are in a large, light serif. Light mode is warm white
with bronze. Corners are square and lines are hairlines. The
theme opens in dark. It suits a deck with few words to a slide.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.noir-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Cormorant Garamond for headings, figures, and quotations, Jost for body.
`--slide-font-mono` is Jost as well, and code uses the app's mono. `theme.css`
loads the files from `../fonts/`, so no font host is called. The licenses are
SIL OFL 1.1, next to the files: `cormorant-garamond.OFL.txt`, `jost.OFL.txt`.

Cormorant is light and small for its size, so the title and heading tokens are
larger than in the other themes. Avoid it below `--slide-subheading-size` in a
block of your own. Figures are lining.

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
- `grid`: vertical lines in `--slide-grid-color`.
- `spotlight`: the card color, edge to edge.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing, the frame included.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- Titles, figures, cards, columns, and timeline steps are centered. Tables, code,
  and list items are aligned to the start. An opener with a rail keeps its
  columns.
- Cards have no fill and no border. The accent card takes a champagne border.
- A `Timeline` is a hairline with a dot for each step, filled once the step is
  done.
- `BulletList` markers are short hairlines.

## Header and footer

Both strips sit in the margin outside the frame. The slide title is in italic
serif. Progress is a hairline along the bottom
edge. `--slide-chrome-size` and `--slide-chrome-foreground` set the size and
color.

## Tokens only this theme has

- `--noir-mat`: the margin outside the frame, and the height of the header and
  the footer.
- `--noir-frame`: the color of the frame.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.noir-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
