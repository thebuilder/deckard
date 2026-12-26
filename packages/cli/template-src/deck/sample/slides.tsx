import {
  FeatureGrid,
  HeroSlide,
  OpenContentSlide,
  RevealList,
} from "@/app/slides/blocks"
import "server-only"

import type { SlideDefinition } from "@thebuilder/deckard-core"

const revealPoints = [
  {
    description: "Press the right arrow key to show the next one.",
    title: "One point at a time",
  },
  {
    description: "Hidden points keep their space, so the slide does not shift.",
    title: "Nothing moves",
  },
  {
    accent: true,
    description: "Set stepCount on the slide to the number of points.",
    title: "Your turn",
  },
] as const

export const slides: SlideDefinition[] = [
  {
    slug: "intro",
    title: "__DECK_TITLE__",
    notes: "Notes you write here show in the presenter window. Press P.",
    body: (
      <HeroSlide description="Edit deck/slides.tsx to replace these slides with yours." />
    ),
    background: "hero",
  },
  {
    title: "Where to edit",
    body: (
      <OpenContentSlide>
        <FeatureGrid
          items={[
            {
              description:
                "The slides, in order. Only body is required.",
              title: "deck/slides.tsx",
            },
            {
              description:
                "The title, header, footer, and theme.",
              title: "deck/deck.ts",
            },
            {
              description:
                "The layouts these slides use, as source you can change.",
              title: "app/slides/blocks/",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    title: "Reveal in steps",
    stepCount: revealPoints.length,
    body: (
      <OpenContentSlide>
        <RevealList items={revealPoints} />
      </OpenContentSlide>
    ),
  },
  {
    title: "Thank you",
    background: "closing",
    body: <HeroSlide description="Questions?" />,
  },
]
