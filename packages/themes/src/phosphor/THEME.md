# Phosphor theme

A character display. Pictures, meters, and progress are made of square cells
that grow and shrink with the light, and headlines are set in a dot matrix. Dark
mode is a green tube that falls off toward its corners. Light mode is a printout
on barred paper with feed holes down both sides, and its rows are the printed
bars. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.phosphor-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Doto for display headlines and figures, JetBrains Mono for everything else.
`theme.css` loads the files from `../fonts/`, so no font host is called. The
licenses are SIL OFL 1.1, next to the files: `doto.OFL.txt`,
`jetbrains-mono.OFL.txt`.

A monospaced face sets fewer characters to a line than a proportional one. Run
`deckard check-overflow` when you switch an existing deck to this theme.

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

- `default`: the tube in dark mode, the barred paper in light mode.
- `grid`: one point for each character cell, `--slide-cell` apart.
- `spotlight`: the same as `default`.
- `accent`: the whole screen in reverse video, with the text in
  `--primary-foreground`.
- `none`: nothing.

A `hero` slide has a mountain under its headline, a `breaker` and a hero with a
rail have a range from edge to edge, and a `statement` has the trace of a voice.
The pictures take the height the words leave, so a longer headline shows less of
the picture and never runs over it. They are masks in the color of the accent.

## Blocks

- The title of a content slide is a bar in reverse video.
- `StatGrid` gives the first figure the width of the screen in reverse video.
  The others share the row under it. Figures shrink to fit the height a long
  title leaves. A `meter` on the first figure is a field of cells along the
  floor of its panel, and only whole cells are filled.
- Cards and columns are panes with the title in a strip along the top.
- `Timeline` draws a column of cells for each milestone: solid when it is done,
  points until then.
- Tables, lists, contents, and logs print a bar behind every other row in light
  mode and a rule between rows in dark mode.
- Code runs on a tube in both modes, and every syntax color is a shade of the
  accent.
- Words over a full-canvas picture stand on a title bar.
- A quotation has the trace under it, in the height the words leave.
- An alert row in a `LogList` is colored across the whole row.

## Header and footer

Progress is a row of cells beside the slide number. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color.

## Options

- `art: "quiet"`: the pictures become a band of fine cells along the foot of
  display layouts. Title bars and panes lose their dissolving edges.
- `art: "off"`: a flat screen with no cells behind the content, and no bars or
  feed holes in light mode. Headlines move to the foot of the slide, and the
  credits of an opener become a status line.
- `accent`: the screen, the paper, the glow, and the cells are all tinted from
  it, so an amber accent gives an amber display. In dark mode a dark accent is
  lightened for the cells, the pictures, and the cursor.

## Tokens only this theme has

- `--slide-font-display`: the dot matrix face.
- `--slide-cell`: the size of one cell in meters, progress, and panes.
- `--slide-halo`: the glow on display type. It is `none` in light mode.
- `--slide-bar`, `--slide-margin-strip`: the printed bar and the strip that
  holds the feed holes in light mode.
- `--slide-page-bar`, `--slide-row-bar`, `--slide-row-rule`: the bar behind the
  page, the bar behind a row, and the rule between rows.
- `--slide-art-color`: the accent as the screen draws it.
- `--slide-art-strength`: how strongly the accent prints in a picture.
- `--slide-cells-range`, `--slide-cells-ridge`, `--slide-cells-wave`: the
  pictures, as masks. Point one at another image to change the picture.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.phosphor-theme`. A rule on `:root` or `.dark` also
  changes the deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its
  own mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
