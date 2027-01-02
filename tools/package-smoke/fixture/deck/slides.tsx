import type { SlideDefinition } from "@thebuilder/deckard-core"
import { SlideStep } from "@thebuilder/deckard-core/components"
import { discoverSlides } from "@thebuilder/deckard-core/discovery"

import { BulletList, FeatureGrid } from "@/app/slides/blocks/collections"
import {
  FullscreenMediaSlide,
  ImageShowcaseSlide,
} from "@/app/slides/blocks/media"
import {
  BreakerSlide,
  HeroSlide,
  OpenContentSlide,
} from "@/app/slides/blocks/templates"
import { SlideHeading } from "@/app/slides/blocks/typography"
import { Counter } from "@/deck/counter"

const sampleImage = "/sample.svg"

const discovered = discoverSlides(
  import.meta.glob("./slides/**/*.slide.tsx", { eager: true }),
  { sort: "order" }
)

async function AsyncSlide() {
  const rows = await Promise.resolve(["awaited on the server", "then rendered"])

  return (
    <ul className="space-y-2 text-[length:var(--slide-body-size)]">
      {rows.map((row) => (
        <li key={row}>{row}</li>
      ))}
    </ul>
  )
}

export const slides: SlideDefinition[] = [
  {
    body: (
      <h1 className="text-[length:var(--slide-title-size)]">
        A plain Next.js app
      </h1>
    ),
    slug: "hello",
    title: "Hello",
  },
  {
    body: <AsyncSlide />,
    title: "Async",
  },
  ...discovered,
  {
    body: (
      <div className="space-y-4">
        <SlideStep step={0}>First</SlideStep>
        <SlideStep step={1}>Second</SlideStep>
      </div>
    ),
    stepCount: 2,
    title: "Stepped",
  },
  {
    body: <Counter />,
    slug: "interactive",
    title: "Interactive",
  },
  {
    body: (
      <HeroSlide description="These blocks came from deckard add blocks." />
    ),
    slug: "hero",
    title: "Hero",
  },
  {
    body: <BreakerSlide description="A section divider." />,
    title: "Breaker",
  },
  {
    body: (
      <OpenContentSlide description="A list and a grid.">
        <BulletList items={["One", "Two"]} />
        <FeatureGrid
          items={[
            { description: "The first card.", title: "First" },
            { description: "The second card.", title: "Second" },
          ]}
        />
      </OpenContentSlide>
    ),
    title: "Collections",
  },
  {
    body: (
      <ImageShowcaseSlide
        image={{ alt: "A placeholder", caption: "A caption", src: sampleImage }}
      >
        <SlideHeading description="Image left, copy right." title="Showcase" />
      </ImageShowcaseSlide>
    ),
    layout: "fullscreen",
    title: "Showcase",
  },
  {
    body: (
      <FullscreenMediaSlide
        media={{ alt: "A placeholder", kind: "image", src: sampleImage }}
        overlay="strong"
      >
        <SlideHeading title="Media" />
      </FullscreenMediaSlide>
    ),
    layout: "fullscreen",
    title: "Fullscreen",
  },
]
