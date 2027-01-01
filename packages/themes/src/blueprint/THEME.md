# Blueprint theme

Technical drawing. The art is one machine, a planetary gear set on its shaft, and
each kind of slide shows a different part of it at a different scale. Dark mode
is prussian blue drawn in near-white, and light mode is the same drawing in blue
on cool white. Content is set out with the devices of a drawing: dimension lines,
hatched sections, balloons, and a parts list. The theme opens in dark.

`theme.css` holds the colors, sizes, backgrounds, header, and footer, scoped to
`.blueprint-theme` on the slide canvas. `index.ts` exports the `SlideTheme` that
`deck/deck.ts` passes to `defineDeck`. The deck controls, the slide list, and
the presenter window use the app's own tokens and are not affected.

## Typography

Barlow Semi Condensed for headings and figures, Barlow for body, Azeret Mono for
times and code. `theme.css` loads the files from `../fonts/`, so no font host is
called. The licenses are SIL OFL 1.1, next to the files:
`barlow-semi-condensed.OFL.txt`, `barlow.OFL.txt`, `azeret-mono.OFL.txt`.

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
- `grid`: squared paper in `--slide-grid-color`.
- `spotlight`: the sheet one tone deeper.
- `accent`: the accent color across the canvas, drawn in
  `--slide-accent-ink`.
- `none`: nothing.

`hero` and `statement` paint `default`, `breaker` paints `spotlight`, and
`closing` paints `accent`.

An opener has the gear set cropped by the right-hand edge. A section break is a
close detail of the mesh on the left. A statement stands over the shaft in
section, and a close over the top of the ring gear. A quotation has the gear set
at its edge.

## Blocks

- Each figure in a `StatGrid` is measured by a dimension line, over a hatched
  section that fills the height left under the captions.
- Cards are one part cut into pieces, and the cut faces are hatched. The accent
  card is solid.
- `Timeline` steps are holes on a center line. A finished one is hatched, and the
  line ahead of the last finished one is dashed.
- `ContentsList` and ordered lists number their items in balloons with leaders.
- `DataTable` is a ruled parts list, and its highlighted row is solid.
- `CodeBlock` and a content panel are plates with a heavy outline and a hatched
  edge. Beside code, each note points at it with a leader.
- `ProseSlide` sets its copy between extension lines, with the rail in a ruled
  block beside it.
- A caption and an attribution hang from a dimension line.
- Media frames show the whole picture. `fit: "cover"` applies to
  `FullscreenMediaSlide`.
- A unit that does not fit beside its figure in a `StatGrid` drops under it.

## Header and footer

Header and footer have no rule. Each label knocks the drawing out behind itself.
Progress is a scale along the bottom edge that fills as the deck advances.
`--slide-chrome-size` and `--slide-chrome-foreground` set the size and color.

## Options

`customizeTheme` sets these for a whole deck.

- `art: "quiet"` moves a smaller gear set to the corner or the edge of slides with
  a role, stands a smaller shaft in the corner of a statement, and removes the
  hatching and the drawing from content.
- `art: "off"` removes the drawing. Titles are larger and stand under a dimension
  line as wide as the slide.
- `accent` recolors the construction lines, the accent card, the highlighted row,
  and the accent field. The areas are painted with `--slide-accent-fill` and the
  type on them with `--slide-accent-ink`.

## Tokens only this theme has

- `--blueprint-at-x`, `--blueprint-at-y`, `--blueprint-zoom`, `--blueprint-turn`:
  where the gear set sits, its scale, and its angle. Set them on a role to frame
  a different detail.
- `--blueprint-ink`, `--blueprint-line`: the color of the object and of the
  construction lines.
- `--blueprint-heavy`, `--blueprint-thin`: the two line weights.
- `--blueprint-hatch`: the section lining.
- `--blueprint-sheet`: the color a label or a title knocks out with.
- `--blueprint-bore`: the size of a hole in a `Timeline`.

## Changing it

- Define every color in both the light and the dark block. `deckard validate`
  fails when a token is dark-only.
- Move `--primary`, `--primary-foreground`, and `--ring` together.
- Keep text at 4.5:1 or better against `--background`, `--card`, and `--primary`.
  Type on the accent card is the pair to check first.
- Scope every rule to `.blueprint-theme`. A rule on `:root` or `.dark` also changes the
  deck controls and the presenter window.
- Copy the two-part dark selector when you add a dark rule. A deck can set its own
  mode on the canvas, so `.dark` on the document is one of two switches.
- If you rename the class, rename it in `index.ts` too.
- Use tokens for color inside a slide, such as `text-foreground` or `bg-card`. A
  fixed color like `text-white` does not follow the theme.

The part names a theme can style are listed in
`@thebuilder/deckard-core/styles.css`, under "Block part contract".
