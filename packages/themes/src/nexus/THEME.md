# Nexus theme

A precision instrument, seen from close up. One dial of fine ticks is larger than
the slide, so most slides show an arc of it, with a single hand in the accent. Each
layout sets the dial in another place. Dark mode is blue-black with an orange hand,
and light mode is a white enamel face with burnt orange. Surfaces are flat with
square corners. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.nexus-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Saira in a light, slightly condensed cut for headings and figures, IBM Plex Sans
for body, IBM Plex Mono for units, times, and code. `theme.css` loads the files
from `../fonts/`, so no font host is called. The licenses are SIL OFL 1.1, next to
the files: `saira.OFL.txt`, `ibm-plex-sans.OFL.txt`, `ibm-plex-mono.OFL.txt`.

Saira is narrow, so a headline holds more words than in most themes. Use a weight
of 400 or more when you set it below `--slide-subheading-size`.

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

- `default`: the sheet, with the dial at the left edge. A slide with figures or a
  timeline has it across the middle as a shallow dome, set low enough for a title
  of three lines.
- `grid`: vertical lines in `--slide-grid-color`, with no dial.
- `spotlight`: the card color, with the dial.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground` and the dial cut into it.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`. The role still sets where the dial is. A hero without
a role gets the dial of an opener.

## Blocks

- A hero with a rail sets the rail in one row along the foot of the slide.
- Figures hang under the dome in large, thin numerals, and the outer ones hang
  lower. A `Timeline` follows the same curve.
- Cards are plates with a scale along the top edge and their text under it.
  The accent card is filled with the accent.
- Each row of a `ContentsList` has a line that points to the dial.
- Columns in a `ColumnGrid` are divided by lines that run to the foot of the slide.
- Code in a `CodeSplitSlide` or a `FocusSlide` is a plate with the scale down its
  edge, one long tick to a line. Notes start level with the top of the plate. The
  type steps down as the code gets longer.
- The highlighted table row is filled with the accent.
- A meter is a length of the scale, lit as far as its value. Figures with a meter are
  smaller, which leaves room for it under the dome.

## Header and footer

Both strips have no rules. On a content slide the dial shows the progress: the hand
moves along the arc as the deck advances, and the ticks behind it are lit. Role
slides and slides with no dial show a line along the bottom edge.
`--slide-chrome-size` and `--slide-chrome-foreground` set the size and color.

With progress off, the hand rests in the middle of its travel.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` keeps a small dial in the corner of role slides and removes it
  from content, which then uses the full width. Progress is a line.
- `art: "off"` removes the dial, and sets titles and quotations larger across the
  width of the slide. The scale on a card or a meter becomes a line.
- `accent` recolors the hand, the lit ticks, the accent card, and the accent
  field. Areas keep a pale accent as picked, and letters are darkened until they
  read.

## Tokens only this theme has

- `--nexus-x`, `--nexus-y`, `--nexus-r`: the center of the dial and its radius, in
  canvas pixels.
- `--nexus-from`, `--nexus-to`: where the hand starts and ends, in degrees
  clockwise from twelve.
- `--nexus-reach`: how far in from the rim the hand goes.
- `--nexus-hand-ink`: the color of the hand, the lit ticks, and a finished step. In
  dark mode an accent with no hue becomes near white here, so the hand stays
  brighter than the other ticks.
- `--nexus-clear`: a mask that fades the ticks where text sits on them.
- `--nexus-inset`: the left margin, wide enough to clear the dial.
- `--nexus-tick`, `--nexus-sheen`, `--nexus-shade`: the ink of the ticks, the
  brushed light on the face, and the shadow around the rim.
- `--nexus-scale`: the straight scale on cards and meters, as a `background`
  value.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.nexus-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
