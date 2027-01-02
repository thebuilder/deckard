# __DECK_TITLE__

A slide deck on [Deckard](https://deckard.thebuilder.dk): a Next.js app that
renders each slide on a fixed 1920x1080 canvas.

- `deck/slides.tsx`: the slides, in the order they are shown. A slide is an
  object with a `body`, and usually a `slug`, a `title`, and `notes`.
- `deck/deck.ts`: the title, the theme, the header, and the footer.
- `app/slides/blocks/`: the layouts a slide is built from. They belong to this
  deck: change what a block renders here, and how it looks in the theme. For a
  new one, see "Adding a block".
- `deck/theme/`: the theme, once `deckard eject theme` has copied one in. Until
  then `deck.ts` imports a built-in from `@thebuilder/deckard-themes`.

The docs are at https://deckard.thebuilder.dk. Add `.md` to a page's address for
the plain text, or read https://deckard.thebuilder.dk/llms.txt for the list.

## Commands

Run these with the package manager whose lockfile is in this directory.

| Script                 | What it does                                                         |
| ---------------------- | -------------------------------------------------------------------- |
| `dev`                  | the deck, with an amber outline on a slide that does not fit          |
| `deck:validate`        | checks the slides and the theme, in about a second                   |
| `deck:check-overflow`  | builds the deck, fails on any slide clipped in light or dark mode    |
| `deck:screenshots`     | one PNG per slide in `out/screenshots`, `--light` for light mode     |
| `deck:contact-sheet`   | those PNGs in one image, `out/contact-sheet.png`                     |
| `export:pdf`           | `out/slides.pdf`                                                     |

After a change: `deck:validate`, then `deck:check-overflow`, then look at a
fresh contact sheet. These flags shorten the loop:

- `deckard check-overflow --slide intro,roadmap` checks the slides you changed.
  `screenshots` takes `--slide` too. The ids are the slugs in the deck.
- `deckard screenshots --sheet` captures the deck and writes
  `out/contact-sheet.png` in one run.
- `deckard screenshots --out out/before --sheet` keeps a set to compare with.
  `deck:screenshots` empties `out/screenshots` first.

## Writing a slide

- Start from a block in `app/slides/blocks/`. Each one has a comment that says
  what it is for.
- One bordered surface per slide. Put a grid, a table, a list, or a code sample
  in `OpenContentSlide` or `FocusSlide`, and flat content in `ContentSlideCard`.
- Set `background: "hero"` on the opener, `"breaker"` on a section break,
  `"statement"` on the sentence the talk is built around, and `"closing"` on the
  last slide.
- Size with percentages and fixed values. `vh`, `vw`, and `sm:` or `lg:` follow
  the browser window, and the canvas does not.
- Color with `text-muted-foreground`, `bg-card`, and the other tokens, never with
  a literal color, so the slide follows the theme and the color mode.
- `deck/slides.tsx` is a Server Component. Put `"use client"` in a component the
  slide renders, not in that file.
- `notes` ships in the page's HTML. Keep secrets out of it.

## Adding a block

1. Write the component in `app/slides/blocks/`. Give each part a `data-slide-*`
   attribute and no class, so a theme can restyle it. Put `data-slide-surface` on
   the outer element when it paints a border or a background.
2. Give the parts their default look in `app/globals.css`, in `@layer base`.
3. Export it from `app/slides/blocks/index.ts`.

## Changing the theme

`deckard add theme <name>` switches to another built-in.

To use a brand color, or show less of a theme's artwork, wrap the theme in
`deck/deck.ts`. Any hex works: each color mode gets a version that reads.

```ts
theme: customizeTheme(atelier, { accent: "#0b5fff", art: "quiet" }),
```

`customizeTheme` comes from `@thebuilder/deckard-core`. `art` is `"full"`,
`"quiet"`, or `"off"`.

For a look of your own:

1. `deckard eject theme --as <name>` copies the current theme into `deck/theme/`
   under that name. It updates `deck.ts` too.
2. Read `deck/theme/THEME.md`, then edit `deck/theme/theme.css`. Keep every
   selector under the theme's class, and edit the light and the dark block
   together.
3. Change `card.colors` in `deck/theme/index.ts` to match the new palette. The
   share image cannot read CSS.
4. Run `deck:validate`. It reports text that is hard to read, a token or a part
   name nothing knows, a value a browser drops, a rule outside the theme's class,
   and a missing font. It reads your slides too. A line that starts with `note:`
   does not fail the run, and can be a mistake in a slide.

The tokens a theme may set, and the `data-slide-*` parts it may style, are listed
with a comment each in `node_modules/@thebuilder/deckard-core/styles.css`. The
blocks have no classes: `styles/blocks.css` beside it is their plain look, in
`@layer base`. A theme's rules go in `@layer components`, which wins over that,
and a class on the element, in a block you edit or in your own markup, wins over
both. Layout can change in a theme too:

```css
@layer components {
  .my-theme {
    /* The opener, centered. */
    [data-slide-hero] {
      align-items: center;
      text-align: center;
    }

    /* The slide marked background: "hero", its background layer included. */
    &[data-slide-role="hero"] .slide-background {
      background-color: var(--card);
    }
  }
}
```
