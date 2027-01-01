# Meridian theme

The neutral default. A near-white sheet in light mode, a cool near-black in dark
mode, flat cards with a hairline border, and one blue accent. The title stands
at the top of the slide and the content on its bottom margin. It suits a deck
whose content already has color in it.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.meridian-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Schibsted Grotesk for headings and body, JetBrains Mono for times, table
figures, and code. `theme.css` loads the files from `../fonts/`, so no font host
is called. The licenses are SIL OFL 1.1, next to the files:
`schibsted-grotesk.OFL.txt`, `jetbrains-mono.OFL.txt`.

`h1` and `h2` are tracked tight at a semibold weight. Card and column titles are
a step lighter.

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
- `spotlight`: the muted color, edge to edge.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- The space between a title and its content is left open. Content that needs the
  room grows up into it.
- An opener puts its headline at the top and the sentence under it at the bottom.
- Cards in a single row share a minimum height, with the title at the top and the
  copy at the bottom.
- Meters, timeline markers, and a quotation's portrait are fully rounded.
- Every other part takes the block's own styling.

## Options

`customizeTheme(meridian, { accent: "#0b5fff" })` changes the accent. This theme
has no artwork, so `art` changes nothing.

## Header and footer

Neither strip draws a rule. A middle dot separates the deck name from the slide
title, and progress is a hairline along the bottom edge. `--slide-chrome-size`
and `--slide-chrome-foreground` set the size and color.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary` and `--primary-foreground` together. The other accent colors
  are mixed from `--primary`.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.meridian-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
