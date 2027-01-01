"use client"

import { DeckOverview } from "@thebuilder/deckard-core/components"
import type { ComponentProps } from "react"
import { useCustomizedDeck } from "./deck-options"
import { ThemeSwitchBoundary, useDeckTheme } from "./deck-theme"

export function ThemedOverview({
  deck,
  slides,
}: ComponentProps<typeof DeckOverview>) {
  const theme = useDeckTheme(deck.theme)
  const themed = useCustomizedDeck(deck, theme)

  return (
    <>
      <DeckOverview deck={themed} slides={slides} />
      <ThemeSwitchBoundary />
    </>
  )
}
