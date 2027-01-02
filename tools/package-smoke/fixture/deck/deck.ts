import { defineDeck } from "@thebuilder/deckard-core"
import { phosphor } from "@thebuilder/deckard-themes"

import { slides } from "@/deck/slides"

export const deck = defineDeck({
  canvas: { fit: "contain", height: 1080, mode: "fixed", width: 1920 },
  description: "Proves the packed Deckard packages work in another app.",
  footer: { mode: "visible" },
  header: { brand: "Smoke", href: "/", mode: "auto" },
  slides,
  theme: phosphor,
  title: "Smoke",
})
