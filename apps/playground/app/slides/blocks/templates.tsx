"use client"

import { useSlideTitle } from "@thebuilder/deckard-core/components"
import type { RefObject } from "react"
import { useEffect, useRef } from "react"
import { HiddenSlideTitle, SlideHeading } from "@/app/slides/blocks/typography"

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
    <div className="space-y-4" data-slide-intro="">
      <SlideHeading description={description} title={resolvedTitle} />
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
    <div
      className="flex h-full flex-col justify-center gap-[var(--slide-content-gap)]"
      data-slide-content=""
    >
      <SlideIntro description={description} title={title} />

      <div
        className="grid gap-[var(--slide-item-gap)] rounded-[var(--slide-radius-lg)] border border-[var(--slide-surface-border)] bg-[var(--slide-surface)] p-11 leading-[1.45] text-[length:var(--slide-body-size)] shadow-[var(--slide-surface-shadow)]"
        data-slide-panel=""
        ref={panel}
      >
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
    <div
      className="flex h-full flex-col gap-[var(--slide-content-gap)] py-[var(--slide-item-gap)]"
      data-slide-content=""
    >
      <SlideIntro description={description} title={title} />
      <div className="min-h-0 flex-1" data-slide-content-body="">
        {children}
      </div>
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
    <section className="flex h-full w-full flex-col py-[var(--slide-item-gap)]">
      <HiddenSlideTitle />
      {/* flex-1 rather than a centred auto height: an auto row hands the
          caption's margin back to the content, which then paints over it. */}
      <div className="grid min-h-0 w-full flex-1 grid-cols-[minmax(0,1fr)] items-center overflow-hidden [&_:is(img,video)]:h-auto [&_:is(img,video)]:max-h-full [&_:is(img,video)]:w-auto [&_:is(img,video)]:object-contain">
        {children}
      </div>
      {caption ? (
        <p
          className="text-muted-foreground mt-10 shrink-0 text-[length:var(--slide-support-size)]"
          data-slide-caption=""
        >
          {caption}
        </p>
      ) : null}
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
    <div
      className="flex h-full flex-col py-[var(--slide-item-gap)]"
      data-slide-hero=""
    >
      <div className="mt-auto space-y-8" data-slide-hero-copy="">
        {resolvedTitle ? (
          <h1
            className="max-w-[1500px] leading-[1.02] font-bold tracking-[-0.025em] text-balance text-[length:var(--slide-title-size)]"
            data-slide-title=""
          >
            {resolvedTitle}
          </h1>
        ) : null}
        {description ? (
          <p
            className="text-muted-foreground max-w-[1100px] leading-[1.35] text-pretty text-[length:var(--slide-lead-size)]"
            data-slide-lead=""
          >
            {description}
          </p>
        ) : null}
      </div>

      {meta && meta.length > 0 ? (
        <div
          className="text-muted-foreground mt-[var(--slide-content-gap)] flex gap-14 text-[length:var(--slide-support-size)]"
          data-slide-hero-meta=""
        >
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
    <div
      className="grid h-full grid-cols-[minmax(0,1fr)_var(--slide-rail-size)] gap-[var(--slide-content-gap)] py-[var(--slide-item-gap)]"
      data-slide-hero=""
    >
      <div className="flex min-w-0 flex-col">
        <div className="mt-auto space-y-8" data-slide-hero-copy="">
          {resolvedTitle ? (
            <h1
              className="leading-[1.02] font-bold tracking-[-0.025em] text-balance text-[length:var(--slide-title-size)]"
              data-slide-title=""
            >
              {resolvedTitle}
            </h1>
          ) : null}
          {description ? (
            <p
              className="text-muted-foreground leading-[1.35] text-pretty text-[length:var(--slide-lead-size)]"
              data-slide-lead=""
            >
              {description}
            </p>
          ) : null}
        </div>
      </div>

      <dl
        className="mt-auto grid min-w-0 content-end gap-7 border-t-2 border-[var(--slide-surface-border)] pt-9"
        data-slide-rail=""
      >
        {/* min-w-0 because a grid item's automatic minimum is its longest
            unbroken word, and a rail carries URLs and install commands. Without
            it the row keeps its intrinsic width and runs past the frame. */}
        {rail.map((entry) => (
          <div className="min-w-0" key={entry.term}>
            <dt
              className="text-muted-foreground text-[length:var(--slide-support-size)]"
              data-slide-rail-term=""
            >
              {entry.term}
            </dt>
            <dd
              className="text-foreground mt-2 break-words text-[length:var(--slide-support-size)]"
              data-slide-rail-detail=""
            >
              {entry.detail}
            </dd>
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
    <div
      className="flex h-full flex-col items-center justify-center gap-9 text-center"
      data-slide-hero=""
    >
      {resolvedTitle ? (
        <h1
          className="max-w-[1500px] leading-[1.02] font-bold tracking-[-0.025em] text-balance text-[length:var(--slide-title-size)]"
          data-slide-title=""
        >
          {resolvedTitle}
        </h1>
      ) : null}
      {description ? (
        <p
          className="text-muted-foreground max-w-[1100px] leading-[1.35] text-pretty text-[length:var(--slide-lead-size)]"
          data-slide-lead=""
        >
          {description}
        </p>
      ) : null}
      {meta && meta.length > 0 ? (
        <div
          className="text-muted-foreground mt-4 flex gap-14 text-[length:var(--slide-support-size)]"
          data-slide-hero-meta=""
        >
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
    <section
      className="flex h-full flex-col justify-center gap-8"
      data-slide-breaker=""
    >
      {resolvedTitle ? (
        <h1
          className="max-w-[1500px] leading-[1.02] font-semibold tracking-tight text-balance text-[length:var(--slide-title-size)]"
          data-slide-title=""
        >
          {resolvedTitle}
        </h1>
      ) : null}
      {description ? (
        <p
          className="text-muted-foreground max-w-[1100px] leading-[1.35] text-[length:var(--slide-lead-size)]"
          data-slide-lead=""
        >
          {description}
        </p>
      ) : null}
    </section>
  )
}

/* A centered section title. Use BreakerSlide when the section needs a lead. */
export function MinimalBreakerSlide({ title }: { title?: React.ReactNode }) {
  const resolvedTitle = useResolvedSlideTitle(title)

  return (
    <section
      className="flex h-full flex-col items-center justify-center text-center"
      data-slide-breaker=""
    >
      {resolvedTitle ? (
        <h1
          className="max-w-[1400px] leading-[1.02] font-semibold tracking-tight text-balance text-[length:var(--slide-title-size)]"
          data-slide-title=""
        >
          {resolvedTitle}
        </h1>
      ) : null}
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
    <section
      className="flex h-full flex-col justify-center gap-10"
      data-slide-statement=""
    >
      <HiddenSlideTitle />
      <p
        className="max-w-[1560px] leading-[1.06] font-semibold tracking-[-0.02em] text-balance text-[length:var(--slide-title-size)]"
        data-slide-statement-text=""
      >
        {statement}
      </p>
      {source ? (
        <p
          className="text-muted-foreground text-[length:var(--slide-support-size)]"
          data-slide-statement-source=""
        >
          {source}
        </p>
      ) : null}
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
    <section
      className="flex h-full flex-col py-[var(--slide-item-gap)]"
      data-slide-split=""
    >
      <HiddenSlideTitle />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-[var(--slide-content-gap)] overflow-hidden">
        <div className="min-w-0 self-center" data-slide-split-main="">
          {children}
        </div>

        <ul className="grid content-center gap-6" data-slide-split-aside="">
          {notes.map((note, index) => (
            <li
              className="border-t border-[var(--slide-surface-border)] pt-6"
              data-slide-note=""
              // biome-ignore lint/suspicious/noArrayIndexKey: authored note nodes have no stable identity and the rail never reorders
              key={index}
            >
              <p
                className="text-muted-foreground leading-[1.45] text-pretty text-[length:var(--slide-support-size)]"
                data-slide-note-text=""
              >
                {note}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
