import type { Deck } from "@thebuilder/deckard-core"
import { toDeckPresentation, toOverviewSlides } from "@thebuilder/deckard-core"
import { ThemedOverview } from "./themed-overview"

/** The overview with the theme the reader picked, the way ThemedSlidePage does. */
export function ThemedOverviewPage({ deck }: { deck: Deck }) {
  return (
    <ThemedOverview
      deck={toDeckPresentation(deck)}
      slides={toOverviewSlides(deck.slides)}
    />
  )
}
