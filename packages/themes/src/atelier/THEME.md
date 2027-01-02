# Atelier theme

An exhibition poster. One flat disc, taller than the canvas, is cropped by its
edge, with heavy capitals set against it. Type that crosses the disc changes ink
at the edge. Content slides divide the canvas into flat panels that touch each
other and run off the sheet. The colors are red, black, and a cool off-white.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.atelier-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Archivo for headings and body, Space Mono for figures in a table, times, and
code. Display type and figures use Archivo's narrow widths at its heaviest
weight. `theme.css` loads the files from `../fonts/`, so no font host is called.
The licenses are SIL OFL 1.1, next to the files: `archivo.OFL.txt`,
`space-mono.OFL.txt`.

`h1`, `h2`, and the line on a `StatementSlide` are set in capitals. Card titles,
column titles, quotations, and figures keep the case they are written in, so a
component name or a unit stays readable.

Display lines are large. A section break holds a headline of four lines, so run
`deckard check-overflow` after writing a longer one.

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

A `hero` slide has the disc at the right. A `breaker` slide has it rising from
the foot of a black field, a `statement` has a quarter of it in the top corner,
and a `closing` slide has it in the sheet color on an accent field.

## Blocks

- `StatGrid` is a mosaic of panels. The first figure is the largest, and figures
  shrink to fit the height a long title leaves.
- `CardGrid`, `FeatureGrid`, and columns are full-height panels. The accent card
  fills with `--primary`.
- `Timeline` is a staircase, one step for each milestone.
- The highlighted row of a `DataTable` runs edge to edge in the accent.
- A quotation sits on the black field.
- `CodeSplitSlide` puts the code on the black field and the notes on the accent.
- One paragraph in a `ContentSlideCard` is set as display type on the accent.
- Words over a full-canvas picture stand on an accent panel in the corner.
- On a closing slide the lead stands in the accent field. With credits at the
  right it moves to the left margin, inside the disc.

## Header and footer

The footer is a solid bar, and progress fills it with the accent from the left.
`--slide-chrome-size` and `--slide-chrome-foreground` set the size and color.

## Options

- `art: "quiet"`: a smaller disc in the top right corner of display layouts, and
  no disc on content slides.
- `art: "off"`: no disc. An opener and a section break carry their lead on an
  accent panel along the foot of the slide, and the panel stays when there is no
  lead. Panels on content slides stay too.
- `accent`: the disc, the accent panels, the highlighted row, and the progress
  bar follow it. An accent close to black in light mode, or close to white in
  dark mode, turns the panels next to it gray.

## Tokens only this theme has

- `--slide-disc-x`, `--slide-disc-y`, `--slide-disc-r`: the center and the
  radius of the disc. The type reads the same three, so the ink changes where
  the disc is drawn.
- `--slide-disc-fill`, `--slide-disc-ink`: the color of the disc and of the type
  on it.
- `--slide-poster-sheet`, `--slide-poster-ink`, `--slide-poster-tone`: the
  sheet, the ink, and the gray of a neutral panel.
- `--slide-poster-block`, `--slide-poster-block-ink`: the panel that stands next
  to the accent, and the type on it.
- `--slide-code-field`: the field behind the code of a `CodeSplitSlide`.
- `--slide-poster-rule`: the width of every rule.
- `--slide-night`: the black field behind a section break and a quotation.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.atelier-theme`. A rule on `:root` or `.dark` also
  changes the deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its
  own mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
