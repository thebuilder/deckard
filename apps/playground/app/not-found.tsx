import type { SlideSummary } from "@thebuilder/deckard-core"
import { toDeckPresentation, toSlideSummaries } from "@thebuilder/deckard-core"
import { SlideShell } from "@thebuilder/deckard-core/components"
import Link from "next/link"
import { deck } from "@/deck/deck"

const notFoundSlide: SlideSummary = {
  href: "/slides/not-found",
  id: "not-found",
  number: 1,
  stepCount: 0,
  title: "Page not found",
}

export default function SlidesNotFoundPage() {
  return (
    <SlideShell
      deck={toDeckPresentation(deck)}
      footerMode="hidden"
      headerMode={deck.header.mode}
      layout="default"
      presenterEnabled={false}
      slide={notFoundSlide}
      slides={toSlideSummaries(deck.slides)}
    >
      <section className="flex h-full items-center py-12">
        <div className="space-y-[var(--slide-content-gap)]">
          <h1 className="max-w-4xl font-semibold tracking-tight text-pretty text-[length:var(--slide-heading-size)]">
            There is no slide at this address.
          </h1>
          <p className="text-muted-foreground max-w-2xl leading-[1.6] text-[length:var(--slide-lead-size)]">
            The deck may have been reordered since this link was shared.
          </p>
          <div>
            <Link
              className="hover:bg-muted inline-flex rounded-[var(--slide-radius)] border border-[var(--slide-surface-border)] bg-[var(--slide-surface)] px-6 py-3 font-medium text-[length:var(--slide-support-size)]"
              href="/"
            >
              Go to the first slide
            </Link>
          </div>
        </div>
      </section>
    </SlideShell>
  )
}
