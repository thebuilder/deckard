---
name: slide-authoring
description: Write and edit Deckard slides in this repository. Use when adding a slide, rewriting slide copy, reordering a deck, extracting a slide into deck/slides/*.slide.tsx, building a slide block, restyling a slide, or checking a deck change before handing it back.
---

# Authoring Deckard slides

A slide is an object with a `body` in `apps/playground/deck/slides.tsx`, or a
module in `apps/playground/deck/slides/*.slide.tsx` that discovery spreads into
that array. Everything else is metadata.

`apps/playground` is this repository's deck. A presentation someone builds on
Deckard is their own Next.js app with the same `deck/` layout, and every rule
below applies there unchanged. Paths in this skill are written for this repo, so
drop the `apps/playground/` prefix when the deck is a standalone app. An app with
`src/app` keeps them under `src/`.

Read the `THEME.md` of the theme the deck renders before you touch a color or a
size. `apps/playground/deck/deck.ts` names it, and its document sits in
`packages/themes/src/<name>/THEME.md`. A deck that ejected its theme reads
`deck/theme/THEME.md` instead.

## Start from a block

Compose the body from the blocks in `apps/playground/app/slides/blocks/`. Write
new markup only when none of these fits.

| Block                                 | Use it for                                       |
| ------------------------------------- | ------------------------------------------------ |
| `HeroSlide` (templates.tsx)           | the opener, one headline and a credit row        |
| `HeroSplitSlide` (templates.tsx)      | the opener with its facts stood up in a rail     |
| `HeroCenteredSlide` (templates.tsx)   | the centered opener                              |
| `BreakerSlide` (templates.tsx)        | a section divider, with an optional lead         |
| `MinimalBreakerSlide` (templates.tsx) | a centered title                                 |
| `StatementSlide` (templates.tsx)      | one sentence at display size                     |
| `CodeSplitSlide` (templates.tsx)      | a block one side, notes the other                |
| `ContentSlideCard` (templates.tsx)    | intro copy above a bordered panel                |
| `OpenContentSlide` (templates.tsx)    | the same intro with no panel                     |
| `FocusSlide` (templates.tsx)          | one block, no heading                            |
| `BulletList` (collections.tsx)        | three to six points, `ordered` to number them    |
| `RevealList` (collections.tsx)        | points revealed in order with `SlideStep`        |
| `ContentsList` (collections.tsx)      | an agenda: each section and its slide number     |
| `ColumnGrid` (collections.tsx)        | parallel points as ruled columns                 |
| `FeatureGrid` (collections.tsx)       | three parallel cards                             |
| `CardGrid` (collections.tsx)          | cards on two or three columns, one in the accent |
| `StatGrid` (metrics.tsx)              | two to four figures with their comparisons       |
| `QuoteSlide` (prose.tsx)              | someone else's sentence, attributed on a rule    |
| `ProseSlide` (prose.tsx)              | running copy, with short notes beside it         |
| `DataTable` (tables.tsx)              | columns of figures, one row highlighted          |
| `Timeline` (tables.tsx)               | milestones as columns on one rule                |
| `LogList` (tables.tsx)                | timestamped rows with a status                   |
| `ImageShowcaseSlide` (media.tsx)      | copy left, one image right, caption under it     |
| `MediaPair` (media.tsx)               | two captioned frames side by side                |
| `MediaGallery` (media.tsx)            | captioned frames on a grid                       |
| `FullscreenMediaSlide` (media.tsx)    | an image or video bleeding to every canvas edge  |
| `SlideHeading` (typography.tsx)       | your own layout, with the deck's type rhythm     |

Prefer an explicit variant component over a boolean prop. `ContentSlideCard`,
`OpenContentSlide`, and `FocusSlide` are three components rather than one with a
`variant` prop, and so are `HeroSlide`, `HeroSplitSlide`, and
`HeroCenteredSlide`. Which one to reach for is under "Card, open, or focus".

Every block is left aligned and fills the padded frame. `HeroCenteredSlide` and
`MinimalBreakerSlide` are the only two that centre anything. No `mx-auto` on a
block's outer element, and cap a measure only where prose needs it, in canvas
pixels the way `blocks.css` does.

`StatGrid` takes two to four items and `MediaPair` takes two. The other
collections take any number, and the overflow check reports when there are too
many. `FeatureGrid` is three across, so use `CardGrid` for four.

Blocks fall back to the slide's own `title`, so set it in the metadata and leave
the prop out. `FullscreenMediaSlide` and `ImageShowcaseSlide` draw no heading, so
put a `SlideHeading` in their `children`.

## Leave out the decoration

A slide holds its title and its content. Do not add:

- a small label above a title or a card heading, in capitals or not. Put the
  event, the speaker, and the date in the `meta` row of `HeroSlide`, and drop a
  label that names the topic the title already names.
- section numbers, or `01`, `02`, `03` on points that have no order. Set
  `ordered` on `BulletList` when the order matters.
- a pill, a short accent line, or an icon that carries no information.
- capitals with wide letter spacing, or a mono face for anything but code,
  times, and figures.

## Card, open, or focus

Put at most one bordered surface on a slide.

- `ContentSlideCard` when the body has no surface of its own: a paragraph, a
  short definition list, your own flat markup.
- `OpenContentSlide` when the body brings its own frame: `FeatureGrid`,
  `BulletList`, `StatGrid`, `CodeBlock`, a chart, a table.
- `FocusSlide` when the body needs no heading: a code sample, a list of keys, one
  image, three figures. The block gets the whole frame at the normal type scale,
  so a code sample shows more lines rather than bigger ones. `caption` puts one
  line under it, such as a filename. Use `OpenContentSlide` when the slide needs a sentence to make
  sense.

A block with its own surface carries `data-slide-surface`. Put one inside
`ContentSlideCard` and you get a frame inside a frame, and a console warning in
development naming `OpenContentSlide` and `FocusSlide`.

A new block that paints a border or a background needs `data-slide-surface` on
its outer element, so a card wrapped around it says so.

## Name the parts a theme reaches

Themes style blocks through data attributes, such as `data-slide-title`,
`data-slide-list-marker`, and `data-stat-meter`, decorative `::before` content
included. The full list is the block part contract at the bottom of
`@thebuilder/deckard-core/styles.css`.

A slide with a role background also carries `data-slide-role` on the canvas, so a
theme can treat the opener or the last slide differently.

A block carries these attributes and no classes. Its plain look is in
`packages/core/blocks.css`, in `@layer base`, and a theme restyles it from
`@layer components`. A class on the element wins over both. Blocks take no
`className`, so for one slide's exception write the markup in the slide or add a
prop to the block.

To add a block to a standalone deck:

1. Write the component in `app/slides/blocks/` and export it from `index.ts`.
2. Put its default look in `app/globals.css`, in `@layer base`.

To add one to this repository:

1. Write the component in `apps/playground/app/slides/blocks/`. A new file also
   needs an export in `packages/cli/template-src/app/slides/blocks/index.ts`.
2. Put its default look in `packages/core/blocks.css`.
3. Name its parts in the contract comment in `packages/core/styles.css` and in
   `apps/docs/docs/reference/05-tokens.mdx`, and its props in
   `apps/docs/docs/guides/05-blocks.mdx`.
4. Run `pnpm deck:check-themes`, then look at it in each theme.

`pnpm deck:validate` reads the theme and the deck's own slides and stylesheets. It
fails on a part or a token the stylesheets name and nothing knows, a property or a
value a browser drops, a rule outside the theme's class, a missing font, and text
under 4.5:1. An unknown token or part in a `.tsx` file can be a `note:`, which
does not fail the run, so read the notes.

Put real content, such as a status table or a boot log, in a block rather than in
theme CSS.

## Match the theme to the talk

Set a brand color or calm a theme down in `deck/deck.ts`, before ejecting it:

```ts
theme: customizeTheme(atelier, { accent: "#0b5fff", art: "quiet" }),
```

`accent` is one hex color, and core works out the versions that read in light and
dark. `art` is `"full"`, `"quiet"`, or `"off"`: turn it down when the slides bring
their own images. Theme CSS sets accent text in `--primary`, accent areas in
`--slide-accent-fill` with `--slide-accent-ink` on top, and keeps artwork behind `[data-slide-art]`, so a rule you add has to do the same.

## Inline, or its own file

Keep a slide inline in `deck/slides.tsx` while it is metadata plus one block.
Move it to `deck/slides/<name>.slide.tsx` once it loads data, brings a client
widget, or carries long speaker notes.

Extraction moves the slide into the discovered group, and the group lands where
the array spreads it. A slide that has to sit at a particular point in the talk
stays in the array, with its widget in a file beside the modules the way
`deck/slides/canvas-scale-widget.tsx` does.

A slide module exports the component as `default`, plus `meta` and `notes` as
plain values so the deck can title and order it without rendering it:

```tsx
import type { SlideMeta } from "@thebuilder/deckard-core"

export const meta: SlideMeta = { slug: "pricing", title: "Pricing" }
export const notes = "Pause on the middle tier."

export default async function PricingSlide() {
  return <PricingTable plans={await loadPlans()} />
}
```

Both forms load the same way, so choose the one that is easier to edit.

## Server components

Slide entry modules are Server Components. Never put `"use client"` at the top of
`deck/slides.tsx` or a `*.slide.tsx` file. `deck/slides.test.ts` fails on it.

Interactivity goes one level down, in a nested client component the slide
renders. `deck/slides/interactive-demo-widget.tsx` is the worked example.

Fetch with `await` inside the slide component. The route renders the slide after
the data resolves.

A discovered module has to be synchronous. Top-level await anywhere in its
imports turns it into an async module, the eager glob hands back a promise, and
discovery throws naming the file. `CodeBlock` from
`@thebuilder/deckard-core/code-block` does this, so a slide using it stays in the
array.

## Size against the canvas

Size content with `h-full`, percentages, and fixed values. No `svh`, `vh`, `vw`,
and no `sm:` or `lg:` breakpoints inside the canvas. They follow the browser
window, and the canvas is a fixed 1920x1080.

What does not fit gets clipped. `next dev` draws an amber outline and logs a
warning; `pnpm deck:check-overflow` fails on it. Trim the content, or wrap the
part that has to scroll in `SlideScrollArea` from `@thebuilder/deckard-core/components`, so
scrolling never steps the deck.

Both run the same measurement. It reports content past the canvas edge, content
running under `[data-slide-header]` or `[data-slide-footer]`, and a box that
hides its own overflow. Each finding names the part by its `data-slide-*` or
`data-stat-*` attribute. The command measures a slide with every step revealed,
and the outline measures the step on screen.

Content inside a `SlideScrollArea` is exempt from the last two checks, and a
`layout: "fullscreen"` slide is exempt from the header and footer check.

Inside the canvas, style with semantic tokens (`bg-card`, `text-muted-foreground`,
`border-border`) or slide tokens (`--slide-title-size`, `--slide-code-size`,
`--slide-surface`, `--slide-radius`). Never a hardcoded color, and never a raw
font size where a token exists. Changing how a background variant looks is a
`theme.css` edit, not a component edit.

Outside the canvas, in the deck controls, slide list, overview, presenter console, and
dialogs, keep the colors in `packages/core/colors.css`. An app changes them on
`[data-deck-page]`, not on `:root`.

The deck header and footer are inside the canvas and belong to the theme. Core
renders `[data-slide-header]` and `[data-slide-footer]` with named parts for the
brand, the slide title, the meta line, the counter, and `[data-slide-progress]`;
the theme's `theme.css` decides what they look like. `footer: { progress: false }`
in `deck.ts` leaves the progress element out of the deck entirely.

## Metadata

`slug` fixes the URL at `/slides/<slug>`; without one the slide is served at its
1-based position. Lowercase letters, digits, and hyphens only, and unique.

`stepCount` plus `SlideStep` reveals content in phases. Steps stay in the layout
while hidden, so nothing reflows. The overflow check, the screenshots, and the
PDF capture the slide with every step revealed, `mountOnReveal` content included.

`effect` on a `SlideStep`, or on `RevealList`, picks how it arrives: `"fade"`,
`"rise"`, `"scale"`, or `"blur"`. Use one effect through a deck.

`transition` is how the deck moves onto a slide: `"none"`, `"fade"`, or `"push"`.
Set it once in `deck.ts` and override it where the talk turns, such as a section
break. `<MagicMove id="…">` around the same element on two neighbouring slides
carries it from one to the other. Use it when the audience has to follow that
element, and keep its proportions close on both slides. For two versions of the
same code, give the `CodeBlock` on both slides the same `id` instead: the lines
they share move, and `transition: "none"` on the second keeps the title still.

`counted: false` leaves a backup slide out of the slide count. It keeps its URL
and its place in the deck.

`notes` is speaker-only text for the presenter window, which opens with `P`. It
ships in the slide's HTML, so keep secrets out of it.

`layout: "fullscreen"`, `header`, `footer`, and `background` change the frame for
one slide. Use them instead of route-level special cases.

`background` takes `"default"`, `"grid"`, `"spotlight"`, `"accent"`, or
`"none"`. `"accent"` is the inverted statement slide: the canvas floods with the
theme accent and the ink flips, chrome included. Use it once or twice in a deck,
for the one sentence that has to land, and never on two slides in a row.

It also takes the roles `"hero"`, `"breaker"`, `"statement"`, and `"closing"`.
Put `"hero"` on the opener, `"breaker"` on each section break, `"statement"` on
the one sentence the deck is built around, and `"closing"` on the last slide. A
theme that paints the role in `motion`, such as aurora, shows its animated field
there, and every other theme renders the role as `"default"`, `"spotlight"`,
`"default"`, and `"accent"` respectively (`slideBackgroundRoles` in
`packages/core/src/types/slides.ts`). Prefer the role over the variant it falls
back to, so switching the theme to one with fields needs no slide edits.

`order` sorts a discovered module inside the discovered group. It cannot move the
group: the spread position in `deck/slides.tsx` is authoritative, and
`discoverSlides` drops `meta.order` from the definition. The deck sorts with
`sort: "order"`, which reads `meta.order` and falls back to filename order with a
numeric-aware compare, so `2-ordering` sorts before `10-interactive`.

Adding or deleting a `*.slide.tsx` file while `next dev` runs leaves routes
serving stale modules. Restart the dev server.

## Check the work

Run these from the repository root.

```
pnpm deck:validate        # deck resolves, theme is coherent
pnpm deck:check-overflow  # every slide fits the canvas, nonzero exit on clipping
pnpm deck:check-themes    # the same check in every built-in theme
pnpm deck:screenshots     # out/screenshots/<id>.png, dark by default, --light for light
pnpm deck:contact-sheet   # out/contact-sheet.png, every slide in one grid
```

Run `pnpm deck:validate` after any structural change: a new slug, a moved file, a
theme edit. It loads the real deck in about a second.

Run `pnpm deck:check-overflow` after changing slide content, and read the
contact sheet before calling a deck done. Pass `--slide intro,numbers` to either
command to look at a few slides, and `--sheet` to `deck:screenshots` to get the
contact sheet in the same run. Screenshots build the app first and
reuse a fresh build, so the second run is fast.

The check covers light and dark. A change to a type size, a block, or a theme
also moves what fits in the other themes, so run `pnpm deck:check-themes` after
one, or `--theme quorum,noir` for a few of them.
Intrusion into the chrome band depends on the type scale, and a deck that clears
the footer in one theme can run under it in another.

Then the usual gates: `pnpm lint`, `pnpm typecheck`, `pnpm test`.
