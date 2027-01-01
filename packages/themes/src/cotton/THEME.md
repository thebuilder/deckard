# Cotton theme

Cut paper. Large shapes are cut from colored sheets, laid over each other, and run
off the edge of the canvas. The edges are uneven, the way scissors leave them, and
each sheet throws a shadow on the one below. Light mode is a bright table, and
dark mode is the same colored paper on plum.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.cotton-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Bricolage Grotesque for headings and figures, Outfit for body, DM Mono for times,
table figures, and code. `theme.css` loads the files from `../fonts/`, so no font
host is called. The licenses are SIL OFL 1.1, next to the files:
`bricolage-grotesque.OFL.txt`, `outfit.OFL.txt`, `dm-mono.OFL.txt`.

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

- `default`: the table.
- `grid`: squared paper in `--slide-grid-color`.
- `spotlight`: a full sheet in `--cotton-breaker`.
- `accent`: the accent color across the canvas, with the text in
  `--slide-accent-ink`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

Each role has its own arrangement: a frond and a sun on an opener, waves on a
section break, shapes in the corners of a statement, and a pile of half-discs on a
close. A quotation has a pair of cut quotation marks. Pictures, code, and a log
are mounted on a colored sheet that runs off the canvas.

## Blocks

- `StatGrid`, `ColumnGrid`, and a single row of cards are tall sheets that overlap
  and run off the bottom of the slide. More rows of cards overlap downward too.
- The accent card is cut from the accent color.
- `ContentsList` is a stack of strips, one for each section.
- `Timeline` is one long sheet with a disc for each step. A finished step is cut
  from the accent, and the rest from white paper.
- A content panel is a white sheet that runs off the right-hand edge.
- `CodeBlock` is a sheet of plain paper, and its notes are on a scrap laid over the
  edge.
- Under a heading, a list or a table lies on one sheet that runs off the canvas.
- List markers are paper discs, and an ordered list puts the number on them.
- Rows of a `DataTable` and a `LogList` are strips, and the highlighted one is
  colored.
- Media frames show the whole picture. `fit: "cover"` applies to
  `FullscreenMediaSlide`.
- A unit that does not fit beside its figure in a `StatGrid` drops under it.

## Header and footer

Header and footer have no rule. Each label has a scrap of the slide's own color
behind it, which shows where the label lies on a sheet. Progress runs along the
bottom edge. `--slide-chrome-size` and `--slide-chrome-foreground` set the size
and color.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` leaves a small pile of shapes in the corner of slides with a role.
  Sheets on content slides are cut straight, and a quotation fills one flat sheet.
- `art: "off"` removes the shapes and the shadows. Content sheets are flat color,
  butted edge to edge, and titles are larger.
- `accent` recolors the accent sheets and turns the other sheet colors with it, so
  they keep their distance from it on the color wheel. A gray accent makes gray
  paper. The accent sheets are painted with `--slide-accent-fill` and their type
  with `--slide-accent-ink`.

## Tokens only this theme has

- `--cotton-marigold`, `--cotton-orange`, `--cotton-leaf`, `--cotton-sky`,
  `--cotton-pink`, `--cotton-plum`, `--cotton-paper`: the sheets.
  `--cotton-tomato` is the accent.
- `--cotton-ink`: the type on every sheet except the accent.
- `--cotton-hero`, `--cotton-breaker`, `--cotton-statement`: the sheet each role is
  built on. `--cotton-mount` is the one under pictures, code, and a log.
- `--cotton-lift`: the shadow under a cut sheet, as a `filter` value.
- `--cotton-cut-1` to `--cotton-cut-3`, `--cotton-shade-1` to `--cotton-shade-3`,
  `--cotton-fill-1` to `--cotton-fill-3`: the three piles in an arrangement, from
  the bottom up. A cut is the outline, a shade is its shadow, and a fill is the
  colors. Redraw the cut and the shade together.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, and `--ring` together.
- Keep `--cotton-ink` at 4.5:1 or better on every sheet, and
  `--primary-foreground` on `--primary`. `--cotton-ink` on `--cotton-leaf` is the pair to check first.
- Scope every rule to `.cotton-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
