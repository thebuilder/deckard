import { createOverviewPage } from "@thebuilder/deckard-core/next"
import { ThemedOverviewPage } from "@/components/theme-switch/themed-overview-page"
import { exampleDeck } from "@/deck/example-deck"

export const { metadata } = createOverviewPage(exampleDeck)

export default function ExampleOverviewPage() {
  return <ThemedOverviewPage deck={exampleDeck} />
}
