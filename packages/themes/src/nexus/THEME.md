# Nexus theme

An instrument panel. Figures sit in housings under a tick scale, and meters are
cut into segments. Dark mode is blue-black with an amber accent, and light mode
is cool gray with burnt orange. Surfaces are flat with thin borders and nearly
square corners. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.nexus-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Orbitron for headings and figures, IBM Plex Sans for body, IBM Plex Mono for
units, times, and code. `theme.css` loads the files from `../fonts/`, so no font
host is called. The licenses are SIL OFL 1.1, next to the files:
`orbitron.OFL.txt`, `ibm-plex-sans.OFL.txt`, `ibm-plex-mono.OFL.txt`.

Orbitron is wide. Keep headlines short, and run `deckard check-overflow` after
writing one. Statements and quotations are set in IBM Plex Sans.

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
- `grid`: a fine grid with a stronger line at every fifth cell, in
  `--slide-grid-color` and `--slide-grid-major`.
- `spotlight`: the card color, with a tick scale down the left edge.
- `accent`: the accent color across the canvas, with the text in
  `--primary-foreground`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

## Blocks

- Columns, contents lists, logs, and rails open on a line in the accent.
- The sentence under a title moves to the right of it, in small type.
- Each figure in a `StatGrid` has a housing of its own, with a tick scale at the
  top and the caption at the bottom.
- Meters and `Timeline` markers are cut into segments.
- Cards have a bar along the top edge. The accent card's bar, border, and tint are
  in the accent.

## Header and footer

The deck name and the current slide number are in the accent. Progress runs
along the top edge of the footer. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color.

## Tokens only this theme has

- `--nexus-track`: the empty part of a meter, and the bar over a card.
- `--nexus-tick`: the color of the tick scale.
- `--nexus-scale`, `--nexus-scale-block`: the scale itself, along a row and down a
  column, as `background` values.
- `--slide-grid-major`: the stronger grid lines.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, `--accent`, and
  `--slide-accent-soft` together.
- Keep text at 4.5:1 or better against `--background`, `--card`,
  `--slide-surface-muted`, and `--slide-accent-soft`. Muted text on a tinted card
  is the pair to check first.
- Scope every rule to `.nexus-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
