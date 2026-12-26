# Cotton theme

Soft and warm. The sheet is a pale peach in light mode and a dark brown in dark
mode, with blocks of peach, butter, sage, and sky on it. Corners are large, and
cards have a fill in place of a border. The accent is terracotta.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.cotton-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Bricolage Grotesque for headings, Outfit for body, DM Mono for times, table
figures, and code. `theme.css` loads the files from `../fonts/`, so no font host
is called. The licenses are SIL OFL 1.1, next to the files:
`bricolage-grotesque.OFL.txt`, `outfit.OFL.txt`, `dm-mono.OFL.txt`.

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

- `default`: the flat sheet.
- `grid`: a square grid in `--slide-grid-color`.
- `spotlight`: sage with a large sky-blue block.
- `accent`: the accent color across the canvas with a lighter block, and the text
  in `--primary-foreground`.
- `none`: nothing.

`breaker` paints `spotlight` and `closing` paints `accent`. `hero` is peach with a
butter block, and `statement` is butter with a peach block.

## Blocks

- `ContentsList` rows and a `DataTable` sit on rounded surfaces in
  `--slide-surface`.
- Figures, cards, and columns are filled blocks that take peach, butter, sage, and
  sky in turn. The accent card is filled with `--primary`.
- `Timeline` steps are cards, and turn sage once they are done.
- Each status in a `LogList` sits in a pill, colored by its tone.
- A `StatementSlide` is centered.

## Terracotta on text

`--primary` is a fill color. In light mode it is too pale for text on the sheet,
so small accent text uses `--cotton-ink`. In a block of your own, use
`text-accent-foreground` for accent text.

## Header and footer

Neither strip draws a rule. The deck name takes the heading face, and progress
is a rounded line along the bottom edge. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color.

## Tokens only this theme has

- `--slide-pill`: the radius of a pill.
- `--cotton-peach`, `--cotton-butter`, `--cotton-sage`, `--cotton-sky`: the four
  block colors. Body and muted text both clear 4.5:1 on each.
- `--cotton-glow`: the block on `accent`.
- `--cotton-ink`: a darker terracotta for small text.
- `--cotton-alert-ink`: the text on an alert status in a `LogList`.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.cotton-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
