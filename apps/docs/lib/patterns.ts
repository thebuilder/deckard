import { playgroundHref } from "./playground"
import type { SlidePreviewRoute } from "./slide-previews"

type PatternGroup =
  | "Open and divide"
  | "Explain and argue"
  | "Show numbers and plans"
  | "Show evidence"

interface SlidePattern {
  /* What the author writes, frame first. */
  component: string
  group: PatternGroup
  href: string
  name: string
  previewRoute: SlidePreviewRoute & `/slides/${string}`
  use: string
}

function pattern(item: Omit<SlidePattern, "href">): SlidePattern {
  return { ...item, href: playgroundHref(item.previewRoute) }
}

/*
 * The patterns the docs show as pictures. The intent table on the slide
 * patterns page covers every block; this is the set with a slide in the
 * feature deck to photograph.
 */
export const slidePatterns: SlidePattern[] = [
  pattern({
    component: "HeroSlide",
    group: "Open and divide",
    name: "Opener",
    previewRoute: "/slides/intro",
    use: "A title and one line, on the whole canvas.",
  }),
  pattern({
    component: "BreakerSlide",
    group: "Open and divide",
    name: "Section break",
    previewRoute: "/slides/canvas",
    use: "Marks the start of a new part.",
  }),
  pattern({
    component: "OpenContentSlide + BulletList",
    group: "Explain and argue",
    name: "Argument",
    previewRoute: "/slides/presenter",
    use: "Points that each need a full sentence.",
  }),
  pattern({
    component: "ContentSlideCard",
    group: "Explain and argue",
    name: "Framed explanation",
    previewRoute: "/slides/content-card",
    use: "A paragraph or a definition in one panel.",
  }),
  pattern({
    component: "OpenContentSlide + CardGrid",
    group: "Explain and argue",
    name: "Option comparison",
    previewRoute: "/slides/one-surface",
    use: "Alternatives, each with a name and a short explanation.",
  }),
  pattern({
    component: "OpenContentSlide + StatGrid",
    group: "Show numbers and plans",
    name: "Key figures",
    previewRoute: "/slides/numbers",
    use: "Two to four numbers with captions.",
  }),
  pattern({
    component: "OpenContentSlide + Timeline",
    group: "Show numbers and plans",
    name: "Roadmap",
    previewRoute: "/slides/roadmap",
    use: "Dates and sequence, when order matters more than duration.",
  }),
  pattern({
    component: "QuoteSlide",
    group: "Show evidence",
    name: "Pull quote",
    previewRoute: "/slides/quote",
    use: "A quote with its source.",
  }),
  pattern({
    component: "ImageShowcaseSlide",
    group: "Show evidence",
    name: "Image and context",
    previewRoute: "/slides/image",
    use: "An image with text beside it.",
  }),
]

export const patternGroups = [
  ...new Set(slidePatterns.map((item) => item.group)),
] as PatternGroup[]
