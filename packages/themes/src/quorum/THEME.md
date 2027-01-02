# Quorum theme

An annual report. A solid panel of ink runs the full height of the canvas at the
left and holds the title in a large serif. The content sits on the field beside
it in rows that run to the edge of the canvas. The artwork is an assembly seen
from above: rows of seats in a half circle that change color where they cross
the edge of the panel. The seats fill as the deck goes on, so they are the
progress bar. The theme opens in light.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.quorum-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

IBM Plex Serif for titles, figures, quotations, and the notes beside code, IBM
Plex Sans for body text and labels, IBM Plex Mono for times, table figures, and
code. `theme.css` loads the files from `../fonts/`, so no font host is called.
The licenses are SIL OFL 1.1, next to the files: `ibm-plex-sans.OFL.txt`,
`ibm-plex-serif.OFL.txt`, `ibm-plex-mono.OFL.txt`.

The title of a content slide wraps inside the panel and does not move the
content. Shorten a title that runs down to the seats at the foot of the panel.
Quotations are set large, so run `deckard check-overflow` after adding a long
one.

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

- `default`: the panel and a flat field.
- `grid`: a square grid on the field, in `--slide-grid-color`.
- `spotlight`: the same as `default`.
- `accent`: the accent color. On a hero, a breaker, and a statement it fills the
  panel, and on any other layout it fills the field.
- `none`: nothing. Text on the panel takes `--quorum-panel-ink`, so use `none`
  with full-canvas media.

A `hero`, a `breaker`, and a `closing` slide have a wide panel, and a
`statement` leaves a strip of field. A slide with no visible title, such as
`FocusSlide` or a gallery, has a strip of panel. The seats rise from the foot of
a hero and a closing slide, hang from the top of a breaker, and stand at the
side of a statement.

## Blocks

- `StatGrid`, `CardGrid`, `FeatureGrid`, and columns are rows that share the
  height of the field. Figures grow to fill their row.
- The accent card and the highlighted row of a `DataTable` take the color of the
  panel, so the panel reaches across the field.
- `Timeline` is a schedule. The text stands at the left of each row and time
  runs across the right of it, with one block for each milestone that starts
  where the one above it ends. A finished milestone has its block in the accent.
- `CodeSplitSlide` puts the code on the panel and the notes on the field.
- The credits of an opener stand at the foot of the field, inside the seats. A
  rail is a short list at the top of the field.
- Words over a full-canvas picture stand on a panel in the corner.
- The picture beside text runs from the panel to the edge of the canvas. Its own
  shape sets the height.
- The name under a quotation stands on the panel.

## Header and footer

The deck name and the slide number stand on the panel. The slide title and the
deck detail stand on the field. Progress is the seats: on a content slide a
small assembly stands around the slide number. A slide with a narrow panel or a
picture has a line along the foot of the field. `--slide-chrome-size` and
`--slide-chrome-foreground` set the size and color of the text on the field.

## Options

- `art: "quiet"`: a small assembly in the lower right corner of display layouts.
  Content slides have a progress line in place of the seats.
- `art: "off"`: no seats. The panel of a display layout covers the canvas up to
  a strip at the right, and progress is a line.
- `accent`: the first figure, the taken seats, the finished milestones, and
  progress take it, and the panel and the grays are tinted from it. A black or
  gray accent turns the free seats gray, and the first figure takes the ink when
  the accent is too dark for it in dark mode.

## Tokens only this theme has

- `--quorum-panel`, `--quorum-gutter`: the width of the panel, and the space
  between it and the content.
- `--quorum-panel-color`, `--quorum-panel-ink`: the panel and the type on it.
- `--quorum-sheet`, `--quorum-sheet-ink`: the field and the type on it, which
  `accent` leaves alone.
- `--quorum-tone`: a milestone that is not finished yet.
- `--quorum-lead`: the color of the first figure.
- `--quorum-seat-panel`, `--quorum-seat-field`: a free seat on the panel and on
  the field.
- `--quorum-taken-panel`, `--quorum-taken-field`: a taken seat on each.
- `--quorum-seats-x`, `--quorum-seats-y`, `--quorum-seats-r`: the center and the
  radius of the assembly.
- `--quorum-house`: the radius of the small one at the foot of the panel.
- `--quorum-seats`, `--quorum-seats-taken`, `--quorum-house-seats`: the seats,
  as masks.
- `--slide-font-figure`: the serif used by figures, quotations, and notes.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, `--ring`, and `--accent` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and
  `--slide-surface-muted`, and `--slide-accent-ink` against `--slide-accent-fill`.
  Muted text on a muted card is the pair to check first.
- Scope every rule to `.quorum-theme`. A rule on `:root` or `.dark` also changes
  the deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its
  own mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
