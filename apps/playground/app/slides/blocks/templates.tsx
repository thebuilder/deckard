"use client"

import { useSlideTitle } from "@thebuilder/deckard-core/components"
import type { RefObject } from "react"
import { useEffect, useRef } from "react"
import { HiddenSlideTitle } from "@/app/slides/blocks/typography"

interface SlideIntroProps {
  description?: React.ReactNode
  title?: React.ReactNode
}

function useResolvedSlideTitle(title?: React.ReactNode) {
  const contextTitle = useSlideTitle()
  return title ?? contextTitle ?? null
}

function SlideIntro({ description, title }: SlideIntroProps) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <div data-slide-intro="">
      {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
      {description ? <p data-slide-lead="">{description}</p> : null}
    </div>
  )
}

/* The panel always paints its card, so a framed block inside it draws a frame in
 * a frame. This warns in development and names the two layouts to use instead. */
const nestedSurfaceAdvice = [
  "A ContentSlideCard panel holds a block carrying data-slide-surface, so a framed block sits inside a framed panel.",
  "One surface per slide: put the block in OpenContentSlide, or give it the whole frame with FocusSlide.",
].join(" ")

function useNestedSurfaceWarning(panel: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const node = panel.current

    if (process.env.NODE_ENV === "production" || !node) {
      return
    }

    let warned = false

    const check = () => {
      if (warned || !node.querySelector("[data-slide-surface]")) {
        return
      }

      warned = true
      console.warn(nestedSurfaceAdvice)
    }

    // A step reveals its block after the panel mounts, so the check outlives it.
    const observer = new MutationObserver(check)

    observer.observe(node, { childList: true, subtree: true })
    check()

    return () => observer.disconnect()
  }, [panel])
}

export function ContentSlideCard({
  title,
  description,
  children,
}: SlideIntroProps & { children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)

  useNestedSurfaceWarning(panel)

  return (
    <div data-slide-content="panel">
      <SlideIntro description={description} title={title} />

      <div data-slide-panel="" ref={panel}>
        {children}
      </div>
    </div>
  )
}

export function OpenContentSlide({
  title,
  description,
  children,
}: SlideIntroProps & { children: React.ReactNode }) {
  return (
    <div data-slide-content="">
      <SlideIntro description={description} title={title} />
      <div data-slide-content-body="">{children}</div>
    </div>
  )
}

/* One block with the whole frame, no visible heading, and an optional caption
 * under it. The slide's title stays in the page for screen readers. */
export function FocusSlide({
  caption,
  children,
}: {
  caption?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section data-slide-focus="">
      <HiddenSlideTitle />
      <div data-slide-focus-body="">{children}</div>
      {caption ? <p data-slide-caption="">{caption}</p> : null}
    </section>
  )
}

/* The opener. The title block sits at the bottom of the frame, and the meta row
 * is the credit line under it. */
export function HeroSlide({
  title,
  description,
  meta,
}: SlideIntroProps & { meta?: readonly string[] }) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <div data-slide-hero="">
      <div data-slide-hero-copy="">
        {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
        {description ? <p data-slide-lead="">{description}</p> : null}
      </div>

      {meta && meta.length > 0 ? (
        <div data-slide-hero-meta="">
          {meta.map((entry) => (
            <span key={entry}>{entry}</span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export interface RailEntry {
  detail: React.ReactNode
  term: string
}

/* HeroSlide with its facts in a column on the right. Use it when the title runs
 * to three lines or the facts need a term each. */
export function HeroSplitSlide({
  title,
  description,
  rail,
}: SlideIntroProps & { rail: readonly RailEntry[] }) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <div data-slide-hero="split">
      <div data-slide-hero-copy="">
        {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
        {description ? <p data-slide-lead="">{description}</p> : null}
      </div>

      <dl data-slide-rail="">
        {rail.map((entry) => (
          <div data-slide-rail-row="" key={entry.term}>
            <dt data-slide-rail-term="">{entry.term}</dt>
            <dd data-slide-rail-detail="">{entry.detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* The centered opener. */
export function HeroCenteredSlide({
  title,
  description,
  meta,
}: {
  description?: React.ReactNode
  meta?: readonly string[]
  title?: React.ReactNode
}) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <div data-slide-hero="centered">
      {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
      {description ? <p data-slide-lead="">{description}</p> : null}
      {meta && meta.length > 0 ? (
        <div data-slide-hero-meta="">
          {meta.map((entry) => (
            <span key={entry}>{entry}</span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/* A section divider, with room for a lead. */
export function BreakerSlide({ title, description }: SlideIntroProps) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <section data-slide-breaker="">
      {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
      {description ? <p data-slide-lead="">{description}</p> : null}
    </section>
  )
}

/* A centered section title. Use BreakerSlide when the section needs a lead. */
export function MinimalBreakerSlide({ title }: { title?: React.ReactNode }) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <section data-slide-breaker="centered">
      {resolvedTitle ? <h1 data-slide-title="">{resolvedTitle}</h1> : null}
    </section>
  )
}

/* One sentence at display size with an optional attribution. It is a paragraph
 * rather than an h1, so a theme that sets headings in capitals leaves it alone.
 * Pairs with background: "accent". */
export function StatementSlide({
  source,
  statement,
}: {
  source?: React.ReactNode
  statement: React.ReactNode
}) {
  return (
    <section data-slide-statement="">
      <HiddenSlideTitle />
      <p data-slide-statement-text="">{statement}</p>
      {source ? <p data-slide-statement-source="">{source}</p> : null}
    </section>
  )
}

/* A block on the left and notes on the right. The left slot takes any
 * node: a CodeBlock, a diagram, a table. */
export function CodeSplitSlide({
  children,
  notes,
}: {
  children: React.ReactNode
  notes: readonly React.ReactNode[]
}) {
  return (
    <section data-slide-split="">
      <HiddenSlideTitle />
      <div data-slide-split-main="">{children}</div>

      <ul data-slide-split-aside="">
        {notes.map((note, index) => (
          <li
            data-slide-note=""
            // biome-ignore lint/suspicious/noArrayIndexKey: authored note nodes have no stable identity and the rail never reorders
            key={index}
          >
            <p data-slide-note-text="">{note}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
