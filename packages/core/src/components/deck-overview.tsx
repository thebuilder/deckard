"use client"

import { X } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import type { CSSProperties, RefObject } from "react"
import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { slideCountLabel, toSlideSummaries } from "../deck/slide-summary"
import type { DeckPresentation, OverviewSlide } from "../deck/types"
import { isForThisDeck } from "../lib/deck-id"
import { isTypingTarget } from "../lib/event-target"
import {
  overviewSlideParam,
  overviewStepParam,
  slideStepUrl,
} from "../lib/overview-url"
import { cn } from "../lib/utils"
import type { PresenterChannelMessage } from "../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../types/presenter"
import { Button } from "../ui/button"
import { PresenterKeyboardShortcut, PresenterSync } from "./presenter-controls"
import { SlideContextProvider } from "./slide-context"
import { SlideErrorBoundary } from "./slide-error-boundary"
import { SlideFrame } from "./slide-frame"
import {
  cancelBackwardsEntry,
  cancelWaitingPresses,
  HeldSlideStep,
} from "./slide-stepper"
import { StaticMediaBoundary } from "./static-media-boundary"

/** Where the overview was opened from. */
interface Origin {
  index: number
  step: number
}

const thumbnailLink = "[data-overview-link]"

// useSearchParams suspends while the page prerenders. Read beside the grid, so
// the grid stays in the static page.
function OriginReader({
  onRead,
  slides,
}: {
  onRead: (origin: Origin) => void
  slides: OverviewSlide[]
}) {
  const params = useSearchParams()
  const id = params.get(overviewSlideParam)
  const requestedStep = Number(params.get(overviewStepParam))

  useEffect(() => {
    const index = Math.max(
      slides.findIndex((slide) => slide.id === id),
      0
    )
    const lastStep = Math.max((slides[index]?.stepCount ?? 0) - 1, 0)
    const step = Number.isInteger(requestedStep) ? requestedStep : 0

    onRead({ index, step: Math.min(Math.max(step, 0), lastStep) })
  }, [id, onRead, requestedStep, slides])

  return null
}

// One measurement scales every canvas: the thumbnails are all the same width.
function useThumbnailScale(
  list: RefObject<HTMLOListElement | null>,
  canvasWidth: number
) {
  useLayoutEffect(() => {
    const node = list.current
    const thumbnail = node?.querySelector("[data-overview-thumbnail]")

    if (!(node && thumbnail)) {
      return
    }

    const measure = () => {
      node.style.setProperty(
        "--deck-overview-scale",
        String(thumbnail.clientWidth / canvasWidth)
      )
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(thumbnail)

    return () => observer.disconnect()
  }, [canvasWidth, list])
}

// How far an arrow key moves through the grid. A row is as long as the number
// of thumbnails level with the first one.
function gridMove(key: string, links: HTMLElement[], index: number) {
  const top = links[0]?.getBoundingClientRect().top
  const columns = links.filter(
    (link) => Math.abs(link.getBoundingClientRect().top - top) < 1
  ).length
  const last = links.length - 1

  switch (key) {
    case "ArrowLeft":
      return Math.max(index - 1, 0)
    case "ArrowRight":
      return Math.min(index + 1, last)
    case "ArrowUp":
      return index - columns >= 0 ? index - columns : index
    case "ArrowDown":
      return index + columns <= last ? index + columns : index
    case "Home":
      return 0
    case "End":
      return last
    default:
      return
  }
}

// The slide at full canvas size, scaled down by the grid. It is a picture of the
// slide, so nothing in it takes focus, plays, or is read out.
function OverviewCanvas({
  deck,
  slide,
  slideCount,
}: {
  deck: DeckPresentation
  slide: OverviewSlide
  slideCount: number
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 origin-top-left select-none"
      inert
      style={
        {
          "--deckard-scale": "var(--deck-overview-scale, 0)",
          height: deck.canvas.height,
          transform: "scale(var(--deck-overview-scale, 0))",
          width: deck.canvas.width,
        } as CSSProperties
      }
    >
      <SlideContextProvider isPresenterPreview title={slide.authoredTitle}>
        <HeldSlideStep step={lastStepOf(slide)} stepCount={slide.stepCount}>
          <SlideFrame
            background={slide.background}
            deck={deck}
            footerMode={slide.footer}
            headerMode={slide.header}
            layout={slide.layout}
            motion="frozen"
            slide={slide}
            slideCount={slideCount}
          >
            <StaticMediaBoundary className="h-full w-full" enabled>
              <SlideErrorBoundary slideId={slide.id}>
                {slide.body}
              </SlideErrorBoundary>
            </StaticMediaBoundary>
          </SlideFrame>
        </HeldSlideStep>
      </SlideContextProvider>
    </div>
  )
}

const MemoizedOverviewCanvas = memo(OverviewCanvas)

function OverviewItem({
  deck,
  isCurrent,
  slide,
  slideCount,
}: {
  deck: DeckPresentation
  isCurrent: boolean
  slide: OverviewSlide
  slideCount: number
}) {
  return (
    <li className="group/slide relative scroll-my-16">
      <div
        className={cn(
          "border-border group-has-focus-visible/slide:outline-ring group-hover/slide:border-foreground/40 relative overflow-hidden rounded-md border outline-offset-4 [content-visibility:auto] group-has-focus-visible/slide:outline-3",
          isCurrent && "border-foreground ring-foreground ring-1"
        )}
        data-overview-thumbnail=""
        style={{ aspectRatio: `${deck.canvas.width} / ${deck.canvas.height}` }}
      >
        <MemoizedOverviewCanvas
          deck={deck}
          slide={slide}
          slideCount={slideCount}
        />
      </div>
      {/* The link covers the thumbnail from here rather than wrapping it: a
          slide has links of its own, and one link cannot hold another. */}
      <Link
        aria-current={isCurrent ? "true" : undefined}
        className="text-muted-foreground group-hover/slide:text-foreground aria-[current]:text-foreground mt-2 flex gap-2 text-sm outline-none after:absolute after:inset-0"
        data-overview-link=""
        href={slide.href}
        prefetch={false}
      >
        <span className="tabular-nums">{slideCountLabel(slide)}</span>
        <span className="truncate">{slide.title}</span>
      </Link>
    </li>
  )
}

function lastStepOf(slide: OverviewSlide) {
  return Math.max(slide.stepCount - 1, 0)
}

// Where the presenter's keys lead, a step at a time like on the slide itself.
function remoteTargets(slides: OverviewSlide[], { index, step }: Origin) {
  const slide = slides[index]
  const before = slides[index - 1]
  const after = slides[index + 1]
  const here = slideStepUrl(slide.href, step)

  return {
    next:
      step < lastStepOf(slide)
        ? slideStepUrl(slide.href, step + 1)
        : (after?.href ?? here),
    previous:
      step > 0 || !before
        ? slideStepUrl(slide.href, Math.max(step - 1, 0))
        : slideStepUrl(before.href, lastStepOf(before)),
  }
}

// The deck window is showing the overview, and the presenter window still has a
// deck to talk to: it keeps the slide and step the overview was opened from, and
// moving on from there closes the overview.
function usePresenterRemote(
  slides: OverviewSlide[],
  origin: Origin | null,
  enabled: boolean
) {
  const router = useRouter()

  useEffect(() => {
    if (!(enabled && origin) || typeof BroadcastChannel === "undefined") {
      return
    }

    const { next, previous } = remoteTargets(slides, origin)
    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)

    channel.addEventListener(
      "message",
      ({ data }: MessageEvent<PresenterChannelMessage>) => {
        if (!isForThisDeck(data)) {
          return
        }

        if (data.type === "navigate-to-slide") {
          router.push(data.href)
        } else if (data.type === "navigate-next") {
          router.push(next)
        } else if (data.type === "navigate-previous") {
          router.push(previous)
        }
      }
    )

    return () => channel.close()
  }, [enabled, origin, router, slides])
}

/** Every slide in the deck as a thumbnail that opens it. */
export function DeckOverview({
  deck,
  slides,
}: {
  deck: DeckPresentation
  slides: OverviewSlide[]
}) {
  const router = useRouter()
  const list = useRef<HTMLOListElement>(null)
  const [origin, setOrigin] = useState<Origin | null>(null)
  const current = slides[origin?.index ?? 0]
  // What crosses to the presenter window has to be plain data.
  const summaries = useMemo(() => toSlideSummaries(slides), [slides])
  const hasPresenter = deck.presenterHref !== undefined

  useThumbnailScale(list, deck.canvas.width)
  usePresenterRemote(slides, origin, hasPresenter)

  const close = useCallback(() => {
    if (current) {
      router.push(slideStepUrl(current.href, origin?.step ?? 0))
    }
  }, [current, origin, router])

  // A move that the overview interrupted is off.
  useEffect(() => {
    cancelBackwardsEntry()
    cancelWaitingPresses()
  }, [])

  // The slide the overview was opened from starts focused and in view, so the
  // arrow keys move from there.
  useEffect(() => {
    if (!origin) {
      return
    }

    const link =
      list.current?.querySelectorAll<HTMLElement>(thumbnailLink)[origin.index]

    link?.focus({ preventScroll: true })
    link?.parentElement?.scrollIntoView({ block: "center" })
  }, [origin])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        isTypingTarget(event.target)
      ) {
        return
      }

      if (event.key === "Escape" || event.key.toLowerCase() === "o") {
        event.preventDefault()

        // The press that opened the overview may still be held down.
        if (!event.repeat) {
          close()
        }

        return
      }

      const links = [
        ...(list.current?.querySelectorAll<HTMLElement>(thumbnailLink) ?? []),
      ]
      const focused = links.indexOf(document.activeElement as HTMLElement)
      const index = focused === -1 ? (origin?.index ?? 0) : focused
      const next = gridMove(event.key, links, index)

      if (next === undefined) {
        return
      }

      event.preventDefault()
      links[next]?.focus({ preventScroll: true })
      links[next]?.parentElement?.scrollIntoView({ block: "nearest" })
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [close, origin])

  return (
    <main
      className="bg-background text-foreground min-h-svh px-4 pb-8 sm:px-6 lg:px-8"
      data-deck-overview=""
      data-deck-page=""
    >
      <Suspense fallback={null}>
        <OriginReader onRead={setOrigin} slides={slides} />
      </Suspense>
      <PresenterKeyboardShortcut
        enabled={hasPresenter}
        href={deck.presenterHref}
      />
      {origin && current ? (
        <HeldSlideStep step={origin.step} stepCount={current.stepCount}>
          <PresenterSync
            enabled={hasPresenter}
            next={summaries[origin.index + 1]}
            notes={current.notes}
            slide={summaries[origin.index]}
            slides={summaries}
          />
        </HeldSlideStep>
      ) : null}

      <header className="bg-background sticky top-0 z-10 -mx-4 mb-2 flex items-center justify-between gap-4 px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <h1 className="truncate text-base font-medium">{deck.title}</h1>
        <Button
          aria-label="Close the overview"
          onClick={close}
          size="icon-sm"
          title="Close (Esc)"
          type="button"
          variant="ghost"
        >
          <X />
        </Button>
      </header>

      <ol
        className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] sm:gap-x-6 sm:gap-y-8"
        ref={list}
        style={{ "--deck-overview-scale": 0 } as CSSProperties}
      >
        {slides.map((slide, index) => (
          <OverviewItem
            deck={deck}
            isCurrent={index === origin?.index}
            key={slide.href}
            slide={slide}
            slideCount={slides.length}
          />
        ))}
      </ol>
    </main>
  )
}
