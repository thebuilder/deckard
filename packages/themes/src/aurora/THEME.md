# Aurora theme

Northern lights over a dark blue-green sheet. The hero, breaker, statement, and
closing backgrounds draw folds of light, from lime at the source through green
and blue to a violet fringe, and keep it away from the copy. Every other slide is
a flat sheet with rounded cards. Light mode tints near-white with the same
colors. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.aurora-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Space Grotesk for headings, Manrope for body, IBM Plex Mono for units, times,
and code. `theme.css` loads the files from `../fonts/`, so no font host is
called. The licenses are SIL OFL 1.1, next to the files:
`space-grotesk.OFL.txt`, `manrope.OFL.txt`, `ibm-plex-mono.OFL.txt`.

Headings are tightly tracked at a medium weight. Body copy is regular.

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
- `hero`: light from the top right, over a headline at the lower left.
- `breaker`: light rising from the bottom edge, under the title.
- `statement`: light from the top right corner, beside the sentence.
- `closing`: light from the top edge, nearly full width.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing.

## The motion field

`index.ts` maps four background names to a motion field, and the runtime draws
each one in a WebGL canvas inside the background layer. The light spills up from
the bottom edge of the canvas and fades out before the other three.

- `--slide-motion-color-1` is the sheet, `var(--background)`. Set it to anything
  else and the canvas shows up as a rectangle.
- `--slide-motion-color-2` to `--slide-motion-color-5` are the light, from the
  source to the outer fringe. Light mode has its own set.
- `--aurora-left`, `--aurora-top`, `--aurora-width`, `--aurora-height`, and
  `--aurora-turn` place the canvas for one background. They are set together, once
  per background. Keep the bottom edge of the turned canvas outside the slide or
  on its edge, because the light stops there.
- With no WebGL, and in previews, `::before` paints a still glow in the same
  place.
- With reduced motion, and in screenshots and PDF exports, the field holds one
  frame.

After changing a motion color, check the header and the headline on a hero and a
breaker slide in both modes.

## Blocks

- Lists, columns, and logs open on a line in `--slide-aurora-edge`, the accent
  at low strength.
- The accent card takes a stronger tint and an accent border.

## Header and footer

On a slide with light the header and footer take full-strength ink, and each
piece of header text is backed by the sheet's color so it stays readable when the
light passes behind it. The current slide number and the progress line are
in the accent. `--slide-chrome-size` and `--slide-chrome-foreground` set the
size and color.

## Tokens only this theme has

- `--slide-aurora-edge`: the line that opens a column, a contents list, a log,
  or a rail.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.aurora-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
