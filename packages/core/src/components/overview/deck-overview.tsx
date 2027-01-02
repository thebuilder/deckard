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
import { slideCountLabel, toSlideSummaries } from "../../deck/slide-summary"
import type { DeckPresentation, OverviewSlide } from "../../deck/types"
import { isForThisDeck } from "../../lib/deck-id"
import { isTypingTarget } from "../../lib/event-target"
import {
  overviewSlideParam,
  overviewStepParam,
  slideStepUrl,
} from "../../lib/overview-url"
import type { PresenterChannelMessage } from "../../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../../types/presenter"
import {
  PresenterKeyboardShortcut,
  PresenterSync,
} from "../controls/presenter-controls"
import { SlideContextProvider } from "../slide/slide-context"
import { SlideErrorBoundary } from "../slide/slide-error-boundary"
import { SlideFrame } from "../slide/slide-frame"
import {
  cancelBackwardsEntry,
  cancelWaitingPresses,
  HeldSlideStep,
} from "../slide/slide-stepper"
import { StaticMediaBoundary } from "../slide/static-media-boundary"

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
      data-overview-canvas=""
      inert
      style={
        {
          "--deckard-scale": "var(--deck-overview-scale, 0)",
          height: deck.canvas.height,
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
            <StaticMediaBoundary className="slide-fill" enabled>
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
    <li data-overview-slide="">
      <div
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
        data-overview-link=""
        href={slide.href}
        prefetch={false}
      >
        <span data-overview-number="">{slideCountLabel(slide)}</span>
        <span data-overview-title="">{slide.title}</span>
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
    <main data-deck-overview="" data-deck-page="">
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

      <header data-overview-header="">
        <h1>{deck.title}</h1>
        <button
          aria-label="Close the overview"
          data-deck-button="ghost"
          data-deck-button-icon=""
          onClick={close}
          title="Close (Esc)"
          type="button"
        >
          <X />
        </button>
      </header>

      <ol
        data-overview-grid=""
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
