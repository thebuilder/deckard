# Quorum theme

A board pack. The title sits in a narrow column on the left, and the content in a
wide one beside it, under one heavy rule. The sheet is near-white in light mode
and deep blue-gray in dark mode, with a navy accent. The type scale is the smallest of the built-in themes,
which leaves room for wide tables and dense slides. The theme opens in light.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.quorum-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

IBM Plex Sans for headings and body, IBM Plex Serif for figures and quotations,
IBM Plex Mono for times, table figures, and code. `theme.css` loads the files
from `../fonts/`, so no font host is called. The licenses are SIL OFL 1.1, next
to the files: `ibm-plex-sans.OFL.txt`, `ibm-plex-serif.OFL.txt`,
`ibm-plex-mono.OFL.txt`.

The padding is short to match the type scale. If you raise the sizes, raise the
padding with them.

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
- `spotlight`: the card color with a fine diagonal hatch.
- `accent` is the negative of the sheet: ink behind paper-colored type in light
  mode, and the reverse in dark mode.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- `StatGrid`, `CardGrid`, `FeatureGrid`, and `Timeline` are rows read down the
  page, with a hairline between them. A slide holds fewer rows than columns, so
  run `deckard check-overflow` when you switch a deck to this theme.
- The credits or the rail of an opener, and the name under a quotation, sit in
  the title's column.
- Code, media, and other slides without a title keep the full width.
- The highlighted row of a `DataTable` is bold with a strong rule under it, and
  has no fill.
- The accent card is a tinted band across its row.
- Completed `Timeline` markers and `ok` rows in a `LogList` are green. The green
  is `--quorum-positive`, and nothing else uses it.

## Header and footer

A vertical bar separates the deck name from the slide title. Progress runs along
the bottom edge. `--slide-chrome-size` and `--slide-chrome-foreground` set the
size and color.

## Tokens only this theme has

- `--slide-font-figure`: the serif used by figures and quotations.
- `--quorum-column`, `--quorum-gutter`: the width of the title's column and the
  space beside it.
- `--quorum-positive`: the green for a finished milestone and an `ok` status.
- `--quorum-paper`, `--quorum-ink`: the sheet and its ink, which `accent` swaps.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.quorum-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
