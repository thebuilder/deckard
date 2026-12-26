import { defineDeck } from "@thebuilder/deckard-core"
import { __DECK_THEME__ } from "@thebuilder/deckard-themes"
import { slides } from "@/deck/slides"

export const deck = defineDeck({
  canvas: {
    fit: "contain",
    height: 1080,
    mode: "fixed",
    width: 1920,
  },
  description: "__DECK_DESCRIPTION__",
  footer: {
    mode: "visible",
  },
  header: {
    brand: "__DECK_TITLE__",
    href: "/",
    mode: "auto",
  },
  routes: { overview: "/overview" },
  slides,
  theme: __DECK_THEME__,
  title: "__DECK_TITLE__",
})
