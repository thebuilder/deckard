import { defineDeck } from "@thebuilder/deckard-core"
import { ledger } from "@thebuilder/deckard-themes"

import { slides } from "@/deck/slides"

export const deck = defineDeck({
  canvas: { fit: "contain", height: 1080, mode: "fixed", width: 1920 },
  description: "Proves deckard add blocks works in an existing Next.js app.",
  footer: { mode: "visible" },
  header: { brand: "Blocks smoke", href: "/", mode: "auto" },
  slides,
  theme: ledger,
  title: "Blocks smoke",
})
