import type { SlideMeta } from "@thebuilder/deckard-core"
import { FeatureGrid } from "@/app/slides/blocks/collections"
import { OpenContentSlide } from "@/app/slides/blocks/templates"

export const meta: SlideMeta = {
  order: 1,
  slug: "discovery",
  title: "Discovery",
}

export const notes = `Show the file tree next to this slide.

This is optional. A deck that keeps every slide in deck/slides.tsx needs none of it.`

export default function DiscoverySlide() {
  return (
    <OpenContentSlide
      description="This one is deck/slides/20-discovery.slide.tsx."
      title="Slides can live in their own files"
    >
      <FeatureGrid
        items={[
          {
            description:
              "discoverSlides takes every .slide.tsx file in deck/slides and sorts them.",
            title: "Finding them",
          },
          {
            description:
              "Spread the result into the deck array where the group should go.",
            title: "Placing them",
          },
          {
            description:
              "Move a slide out when it has its own data, widgets, or long notes.",
            title: "When to use one",
          },
        ]}
      />
    </OpenContentSlide>
  )
}
