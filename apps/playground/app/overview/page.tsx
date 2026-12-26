import { createOverviewPage } from "@thebuilder/deckard-core/next"
import { ThemedOverviewPage } from "@/components/theme-switch/themed-overview-page"
import { deck } from "@/deck/deck"

export const { metadata } = createOverviewPage(deck)

export default function Page() {
  return <ThemedOverviewPage deck={deck} />
}
