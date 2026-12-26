import type { SlideDefinition } from "@thebuilder/deckard-core"
import { HeroSlide } from "@/app/slides/blocks"
import "server-only"

export const slides: SlideDefinition[] = [
  {
    slug: "intro",
    title: "__DECK_TITLE__",
    background: "hero",
    body: <HeroSlide />,
  },
  {
    title: "Second slide",
    body: <HeroSlide description="Add slides in deck/slides.tsx." />,
  },
]
