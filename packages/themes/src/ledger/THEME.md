# Ledger theme

A broadsheet newspaper. Headlines are condensed, heavy, and as wide as the page.
Rules hold the page together, a thick one over the headline and thin ones between
columns. The art is a ball in coarse halftone, printed in black over a flat disc
of one spot color that is out of register. Light mode is cool newsprint, and dark
mode is its negative.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.ledger-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Roboto Serif for headlines and figures, in its narrowest width, Newsreader for
body, and IBM Plex Mono for times, table figures, and code. `theme.css` loads the
files from `../fonts/`, so no font host is called. The licenses are SIL OFL 1.1,
next to the files: `roboto-serif.OFL.txt`, `newsreader.OFL.txt`,
`ibm-plex-mono.OFL.txt`.

Roboto Serif is one fixed weight and width. Newsreader has an italic, used for
dates, attributions, and table headings.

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

- `default`: the sheet.
- `grid`: column guides in `--slide-grid-color`.
- `spotlight`: a page printed solid, in `--ledger-solid`.
- `accent`: the accent color across the canvas, with the text in
  `--slide-accent-ink`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

The thick and thin rule runs across the top of every slide but a fullscreen
picture. The ball runs off the right-hand edge of an opener, fills the lower half of a section
break in much larger dots, rises as a horizon under a statement, and is lit from
the other side on a close. A quotation has a column of dots at the right-hand
edge, and a `StatGrid` stands on a strip of them.

## Blocks

- The meta row of an opener is a dateline between the top rule and the headline.
- `StatGrid`, `ColumnGrid`, and cards are columns with a rule between them.
- The accent card and the highlighted row of a `DataTable` are solid blocks of the
  accent.
- `Timeline` steps stand under a bar. A finished one is solid, and the rest are a
  halftone tint.
- `CodeBlock` takes the height of the page, with its notes in a ruled column beside
  it.
- `ProseSlide` sets its copy in two columns with a dropped capital.
- A quotation opens with a quotation mark, and its attribution sits at the foot of
  the page.
- Media frames show the whole picture. `fit: "cover"` applies to
  `FullscreenMediaSlide`.
- A unit that does not fit beside its figure in a `StatGrid` drops under it.

## Header and footer

The deck name is set in the headline face and the slide title in italic. Each
label knocks out the dots behind itself. Progress is a bar along the bottom edge.
`--slide-chrome-size` and `--slide-chrome-foreground` set the size and color.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` leaves a small ball in the bottom corner of slides with a role,
  and removes the halftone from content.
- `art: "off"` removes the halftone everywhere. The rules, the columns, and the
  solid blocks stay.
- In both, headlines are larger, the lead sits at the foot of the page under a
  rule, and the figures in a `StatGrid` are rows across the page.
- `accent` is the spot color: the disc, the dots on content slides, the accent
  card, the finished steps, and the accent field. The areas are painted with
  `--slide-accent-fill` and the type on them with `--slide-accent-ink`. The disc
  and the dots shift in lightness where the accent is close to the ink or the
  paper, so the halftone stays visible.

## Tokens only this theme has

- `--ledger-dots`: the halftone, as a `mask-image` value.
- `--ledger-disc`, `--ledger-disc-x`, `--ledger-disc-y`: the radius and the center
  of the spot-color disc.
- `--ledger-ink`, `--ledger-spot`: the color of the dots and of the disc.
- `--ledger-overprint`: the dots on a field of the accent.
- `--ledger-solid`, `--ledger-reverse`: the page and the type of a section break.
- `--ledger-fade`, `--ledger-tone`: the halftone strip and the even tint.
- `--ledger-scotch`, `--ledger-scotch-space`: the thick and thin rule over a
  headline, as a background, and its height.
- `--ledger-rule`: the weight of the rule over a set of columns.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, and `--ring` together.
- Keep text at 4.5:1 or better against `--background`, `--ledger-solid`, and
  `--primary`. The accent is used as type and as a block, so check it both ways.
- Scope every rule to `.ledger-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
