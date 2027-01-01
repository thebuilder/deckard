# @thebuilder/deckard-themes

The built-in themes for [Deckard](https://deckard.thebuilder.dk), a React presentation framework for Next.js. Each export is a `SlideTheme` that carries its own stylesheet and fonts, so importing it is all the setup it needs.

## Use a theme

```ts
// deck/deck.ts
import { defineDeck } from "@thebuilder/deckard-core"
import { phosphor } from "@thebuilder/deckard-themes"

export const deck = defineDeck({
  theme: phosphor,
  // ...
})
```

Set your own accent color, or show less of a theme's artwork:

```ts
import { customizeTheme } from "@thebuilder/deckard-core"

theme: customizeTheme(phosphor, { accent: "#0b5fff", art: "quiet" })
```

`art` is `"full"`, `"quiet"`, or `"off"`.

Every theme is on the [theme gallery](https://deckard.thebuilder.dk/themes), in light and dark.

## Make it yours

```bash
deckard eject theme
```

That copies the theme's stylesheet, fonts, and `THEME.md` into `deck/theme/` and points `deck/deck.ts` at the copy. `deckard add theme <name>` switches back to a built-in.

Fonts that come with a theme are under the SIL Open Font License, subset and self-hosted inside the package.

## Documentation

- [Themes guide](https://deckard.thebuilder.dk/guides/themes)
- [Token reference](https://deckard.thebuilder.dk/reference/tokens)

Requires `@thebuilder/deckard-core`. MIT licensed. Source at [github.com/thebuilder/deckard](https://github.com/thebuilder/deckard).
