# Noir theme

Light through a venetian blind, raked across a dark wall. Each opener, section
break, statement, and close frames the same window from another angle, and a
content slide keeps a narrow strip of it down the right edge. Headlines are in a
large, light serif. Light mode is a warm white wall with the slats in tobacco
brown. Corners are square. The theme opens in dark. It suits a deck with few
words to a slide.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.noir-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Cormorant Garamond for headings, figures, and quotations, Jost for body.
`--slide-font-mono` is Jost as well, and code uses the app's mono. `theme.css`
loads the files from `../fonts/`, so no font host is called. The licenses are
SIL OFL 1.1, next to the files: `cormorant-garamond.OFL.txt`, `jost.OFL.txt`.

Cormorant is light and small for its size, so the title, heading, and figure
tokens are larger than in the other themes. Avoid it below
`--slide-subheading-size` in a block of your own. Figures are lining.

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

- `default`: the wall, with the strip of light at the right edge.
- `grid`: vertical lines in `--slide-grid-color`.
- `spotlight`: the card color, with the light coming from the right.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`. The blind casts light on it in light mode and shadow in
  dark mode.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`. The role still sets the angle of the light. A hero
without a role gets the light of an opener.

## Blocks

- An opener, a statement, and a close set their text at the lower left. A section
  break sets it at the upper left, and at the lower left with the art quiet or
  off.
- A hero with a rail sets the rail in one row along the foot of the slide.
- Figures and `Timeline` steps climb toward the light, one step for each column.
- Cards are slats, edge to edge across the slide. The accent card is the lit one.
- Columns in a `ColumnGrid` become rows with a line between them, each with its
  title on the left.
- A `ContentsList` is set like film credits, with the numbers and the titles on
  either side of one axis.
- Tables, logs, and column rows leave a wider margin, so their last column stays
  clear of the light. The highlighted table row is lit.
- An image beside text is shown whole and reaches the right edge of the slide.
- Code in a `CodeSplitSlide` is set on slats, one to a line, with the notes in
  italics beside it. Code that fills a `FocusSlide` is set the same way. The type
  steps down as the code gets longer.

## Header and footer

Both strips have no rules. Progress is a bar along the bottom edge.
`--slide-chrome-size` and `--slide-chrome-foreground` set the size and color.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` keeps a small patch of light at the upper right of role slides
  and accent slides, and removes it from content.
- `art: "off"` removes the light and the grain. Titles and quotations are set larger
  and use the width of the slide.
- `accent` recolors the light, the slats, the lit card, and the accent field.
  Areas keep a pale accent as picked, and letters are darkened until they read.

## Tokens only this theme has

- `--noir-x`, `--noir-y`, `--noir-width`, `--noir-height`: where the window falls
  on the wall, and its size.
- `--noir-cast`, `--noir-origin`: the angle the light falls at, as a `transform`.
- `--noir-slat`: the distance from one slat to the next.
- `--noir-near`, `--noir-far`: where the sharp light ends and where the soft light
  ends.
- `--noir-opacity`, `--noir-strength`: how bright the light is, for a layout and
  for a color mode.
- `--noir-core`, `--noir-edge`, `--noir-wall`: the colors of the light and of the
  glow around it.
- `--noir-margin`: the width the content leaves free for the light.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.noir-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
