import type { OverviewSlide, ResolvedSlide, SlideSummary } from "./types"

// Copies field by field, so a slide that carries its body comes out plain.
export function toSlideSummary(slide: SlideSummary): SlideSummary {
  return {
    authoredTitle: slide.authoredTitle,
    counted: slide.counted,
    countedNumber: slide.countedNumber,
    countedTotal: slide.countedTotal,
    href: slide.href,
    id: slide.id,
    number: slide.number,
    stepCount: slide.stepCount,
    title: slide.title,
    transition: slide.transition,
  }
}

export function toSlideSummaries(slides: SlideSummary[]): SlideSummary[] {
  return slides.map(toSlideSummary)
}

export function toOverviewSlides(slides: ResolvedSlide[]): OverviewSlide[] {
  return slides.map((slide) => ({
    ...toSlideSummary(slide),
    background: slide.background,
    body: slide.body,
    footer: slide.footer,
    header: slide.header,
    layout: slide.layout,
    notes: slide.notes,
  }))
}

// What a slide list prints beside a title. An uncounted slide has no number of
// its own, and repeating its neighbour's would read as a duplicate.
export function slideCountLabel(
  slide: Pick<SlideSummary, "counted" | "countedNumber" | "number">,
  width = 1
): string {
  if (slide.counted === false) {
    return "·"
  }

  return String(slide.countedNumber ?? slide.number).padStart(width, "0")
}
