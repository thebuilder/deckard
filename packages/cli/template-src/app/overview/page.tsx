import { createOverviewPage } from "@thebuilder/deckard-core/next"
import { deck } from "@/deck/deck"

const { Page, metadata } = createOverviewPage(deck)

export { metadata }
export default Page
