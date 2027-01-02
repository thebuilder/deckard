# Aurora theme

Northern lights over a mountain range. The hero, breaker, and statement
backgrounds carry a soft curtain of light along one edge, highest toward the right,
with ridgelines below that catch it on their crests. A close is the same range in
the accent color, with the sun behind it. Content slides have a low range with a
faint glow behind it. Dark mode is a blue-green night with lime, green, and blue
light. Light mode is a morning sky with blue ridges in front of pale ones. The theme
opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.aurora-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Manrope for headings, figures, and body, IBM Plex Mono for times and code.
`theme.css` loads the files from `../fonts/`, so no font host is called. The
licenses are SIL OFL 1.1, next to the files: `manrope.OFL.txt`,
`ibm-plex-mono.OFL.txt`.

Headings are tightly tracked at a medium weight, and figures are light. Body copy
is regular.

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

- `default`: the sheet, with the low range along the bottom.
- `grid`: a square grid in `--slide-grid-color`, with no range.
- `spotlight`: the same as `default`.
- `breaker`: the light rises behind the range, under a title at the upper left.
- `statement`: the same light, lower, to leave room for a long statement.
- `hero`: the light comes down from the top edge, because the copy sits at the
  lower left. A hero without a role gets a still version.
- `accent`: the accent color across the canvas, with the range in a darker tone
  and the text in `--primary-foreground`. A close paints this one, with the range
  close up and the light behind it.
- `none`: nothing.

## The motion field

`index.ts` maps three background names to a motion field, and the runtime draws
each one in a WebGL 2 canvas inside the background layer. The light rises from
the bottom edge of the canvas and fades into the sheet.

- `--slide-motion-color-1` is the sheet, `var(--background)`. Set it to anything
  else and the canvas shows up as a rectangle.
- `--slide-motion-color-2` to `--slide-motion-color-5` are the light, from
  the edge outward. Light mode has its own set.
- In dark mode `--aurora-dusk` dims the light at the top edge, behind the header.
- `--aurora-height` is the height of the canvas, and so how far the light
  reaches. `--aurora-flip: 1 -1` moves it to the top edge. Both are set per
  background.
- With no WebGL 2, and in previews, `::before` paints a still version in the same
  place.
- With reduced motion, and in screenshots and PDF exports, the field holds one
  frame.

After changing a motion color, check the header, the headline, and the counter on
a hero and a statement slide in both modes.

## Blocks

- A hero with a rail sets the rail in one row along the foot of the slide.
- Figures stand on the ground in front of the range. A `Timeline` runs along the
  horizon, and a finished step has its light up.
- Cards are panes with light rising in them from the foot, and the text at the top.
  The accent card is filled with the accent and glows.
- Columns in a `ColumnGrid` are set in the sky, over a taller range.
- The highlighted table row is filled with the accent.
- Code in a `CodeSplitSlide` hangs in one wide curtain. The type steps down as the
  code gets longer.
- A caption under a figure has room for two lines, and a timeline step for four
  lines of detail. A longer one raises its column.

## Header and footer

On a slide with light the header and footer take full-strength ink. The current
slide number and the progress line are in the accent. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` keeps a band of light at the edge of role slides, and removes the
  range from every slide. A close has a glow at the right edge. Cards are flat plates.
- `art: "off"` removes the light as well. Openers and breaks are set on a flat
  ground, figures and timelines on two tones that meet at the horizon, and a close
  is filled with the accent.
- `accent` recolors the sky too. The four motion colors become the accent and its
  neighboring hues. Areas keep a pale accent as picked, and letters are darkened
  until they read.

## Tokens only this theme has

- `--aurora-horizon`: the height of the ground below the range.
- `--aurora-width`, `--aurora-rise`, `--aurora-offset`: the size of the range and
  how far it is shifted sideways.
- `--aurora-ground`, `--aurora-haze`, `--aurora-rim`: the ground, the color of the
  far ridges, and the light on the crests.
- `--aurora-deep`, `--aurora-depth`: the color that gathers in the front ridges at
  the right, and how much of it. Dark mode sets it to the ground.
- `--aurora-sun`: the light behind the range on a close.
- `--aurora-away`: the end of the scale opposite the text on the accent, which the
  accent card and the accent ground move toward. On a light accent the ground is
  darkened instead, so the range shows.
- `--aurora-glow`: the strength of the glow behind the range on a content slide.
- `--aurora-words`: the height a caption or a timeline step takes on the ground.
- `--aurora-fold`, `--aurora-strength`: the color and strength of a curtain.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.aurora-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
