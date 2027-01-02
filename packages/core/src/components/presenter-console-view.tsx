"use client"

import type { ResizableLayoutCommitDetails } from "@ui-sdk/react/resizable"
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react/resizable"
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react"
import Link from "next/link"
import type { CSSProperties } from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { slideCountLabel } from "../deck/slide-summary"
import type { DeckCanvasConfig, SlideSummary } from "../deck/types"
import { deckKeyDirection } from "../lib/event-target"
import { cn } from "../lib/utils"
import type {
  PresenterChannelMessage,
  PresenterPreviewReadyMessage,
  PresenterPreviewState,
  PresenterPreviewStepMessage,
  PresenterSlideState,
} from "../types/presenter"
import {
  PRESENTER_CHANNEL_NAME,
  PRESENTER_PREVIEW_READY_MESSAGE,
  PRESENTER_PREVIEW_STEP_MESSAGE,
} from "../types/presenter"
import { Button } from "../ui/button"
import { SlideErrorBoundary } from "./slide-error-boundary"
import { SlideViewport } from "./slide-viewport"

function formatClock(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    second: "2-digit",
  }).format(date)
}

function formatElapsed(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => value.toString().padStart(2, "0"))
    .join(":")
}

function getFlowWindow(state: PresenterSlideState | null) {
  if (!state) {
    return []
  }

  const currentIndex = state.slide.number - 1
  const start = Math.max(0, currentIndex - 2)
  const end = Math.min(state.slides.length - 1, currentIndex + 5)

  return state.slides.slice(start, end + 1).map((slide) => ({
    href: slide.href,
    isCurrent: slide.number === state.slide.number,
    label: slideCountLabel(slide),
    title: slide.title,
  }))
}

type FlowItem = ReturnType<typeof getFlowWindow>[number]

function FlowButton({
  disabled,
  item,
  onSelect,
}: {
  disabled: boolean
  item: FlowItem
  onSelect: (href: string) => void
}) {
  const handleClick = useCallback(() => {
    onSelect(item.href)
  }, [item.href, onSelect])

  return (
    <Button
      aria-current={item.isCurrent ? "step" : undefined}
      className={cn(
        "h-auto w-full items-baseline justify-start gap-3 py-1 font-normal",
        !item.isCurrent && "text-muted-foreground"
      )}
      disabled={disabled}
      onClick={handleClick}
      variant="ghost"
    >
      <span
        className={`min-w-6 text-xs tabular-nums ${
          item.isCurrent ? "text-primary" : ""
        }`}
      >
        {item.label}
      </span>
      <span
        className={`truncate text-sm ${item.isCurrent ? "font-medium" : ""}`}
      >
        {item.title}
      </span>
    </Button>
  )
}

// The preview iframe renders a slide route at canvas size, so the deck canvas is the only place these numbers come from.
function toPreviewCanvas(canvas: DeckCanvasConfig): DeckCanvasConfig {
  return { ...canvas, margin: 0 }
}

function PreviewLayer({
  canvas,
  layer,
  src,
  isActive,
  title,
  onLoad,
  onMount,
}: {
  canvas: DeckCanvasConfig
  layer: 0 | 1
  src: string
  isActive: boolean
  title: string
  onLoad: (layer: 0 | 1) => void
  onMount: (layer: 0 | 1, frame: HTMLIFrameElement | null) => void
}) {
  const handleLoad = useCallback(() => {
    onLoad(layer)
  }, [layer, onLoad])

  const handleMount = useCallback(
    (frame: HTMLIFrameElement | null) => {
      onMount(layer, frame)
    },
    [layer, onMount]
  )

  return (
    // A preview is a still. Inert keeps a click from moving focus into the
    // frame, where the console's keys would stop reaching the deck. Autoplay
    // is off for the frame and everything nested in it, so a slide that starts
    // its own sound, such as Web Audio in an embedded page, stays silent here
    // instead of playing alongside the deck and on after the deck moves on.
    // biome-ignore lint/security/useIframeSandbox: the frame is the deck's own route, and a same-origin sandbox that allows scripts can remove itself
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: onLoad is a resource lifecycle event, not a user interaction
    <iframe
      allow="autoplay 'none'"
      className={`pointer-events-none absolute inset-0 border-0 transition-opacity duration-150 ${
        isActive ? "opacity-100" : "opacity-0"
      }`}
      inert
      onLoad={handleLoad}
      ref={handleMount}
      src={src}
      style={{
        height: canvas.height,
        width: canvas.width,
      }}
      title={title}
    />
  )
}

function previewSrc(slidesPath: string, id: string, step: number) {
  return `${slidesPath}/${id}?presenterPreview=1&step=${step}`
}

function postStep(frame: Window | null | undefined, step: number) {
  frame?.postMessage(
    {
      step,
      type: PRESENTER_PREVIEW_STEP_MESSAGE,
    } satisfies PresenterPreviewStepMessage,
    window.location.origin
  )
}

// The slide document is loaded once per slide and stepped from here. Putting the
// step in the src instead would refetch two whole slides on every step press.
function PreviewFrame({
  canvas,
  previewId,
  slidesPath,
  step,
  emptyLabel,
  titlePrefix = "Preview",
}: {
  canvas: DeckCanvasConfig
  previewId: string | null
  slidesPath: string
  step: number
  emptyLabel?: string
  titlePrefix?: string
}) {
  const [activeLayer, setActiveLayer] = useState<0 | 1>(0)
  const [layerIds, setLayerIds] = useState<[string | null, string | null]>([
    previewId,
    null,
  ])
  const [layerSrcs, setLayerSrcs] = useState<[string | null, string | null]>([
    previewId ? previewSrc(slidesPath, previewId, step) : null,
    null,
  ])
  // The iframe key is layer plus src, so a layer that already holds the wanted
  // document fires no second onLoad, and is revealed from here instead.
  const loadedIdsRef = useRef<[string | null, string | null]>([null, null])
  const framesRef = useRef<
    [HTMLIFrameElement | null, HTMLIFrameElement | null]
  >([null, null])
  const stepRef = useRef(step)

  stepRef.current = step

  const handleMount = useCallback(
    (layer: 0 | 1, frame: HTMLIFrameElement | null) => {
      framesRef.current[layer] = frame
    },
    []
  )

  useEffect(() => {
    if (!previewId) {
      loadedIdsRef.current = [null, null]
      setLayerIds((previous) =>
        previous[0] === null && previous[1] === null ? previous : [null, null]
      )
      setLayerSrcs((previous) =>
        previous[0] === null && previous[1] === null ? previous : [null, null]
      )
      return
    }

    if (layerIds[activeLayer] === previewId) {
      return
    }

    const hiddenLayer = activeLayer === 0 ? 1 : 0

    if (layerIds[hiddenLayer] === previewId) {
      if (loadedIdsRef.current[hiddenLayer] === previewId) {
        setActiveLayer(hiddenLayer)
      }

      return
    }

    const nextIds: [string | null, string | null] = [...layerIds]
    const nextSrcs: [string | null, string | null] = [...layerSrcs]
    nextIds[hiddenLayer] = previewId
    nextSrcs[hiddenLayer] = previewSrc(slidesPath, previewId, stepRef.current)
    loadedIdsRef.current[hiddenLayer] = null
    setLayerIds(nextIds)
    setLayerSrcs(nextSrcs)
  }, [activeLayer, layerIds, layerSrcs, previewId, slidesPath])

  useEffect(() => {
    if (!previewId) {
      return
    }

    for (const layer of [0, 1] as const) {
      if (
        layerIds[layer] !== previewId ||
        loadedIdsRef.current[layer] !== previewId
      ) {
        continue
      }

      postStep(framesRef.current[layer]?.contentWindow, step)
    }
  }, [layerIds, previewId, step])

  // A step sent to a frame that is still loading is lost, so each frame says
  // when it is listening.
  useEffect(() => {
    function onMessage(event: MessageEvent<PresenterPreviewReadyMessage>) {
      if (
        event.origin !== window.location.origin ||
        event.data?.type !== PRESENTER_PREVIEW_READY_MESSAGE
      ) {
        return
      }

      for (const layer of [0, 1] as const) {
        const frame = framesRef.current[layer]?.contentWindow

        if (frame === event.source && layerIds[layer] === previewId) {
          postStep(frame, stepRef.current)
        }
      }
    }

    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [layerIds, previewId])

  const handleLoad = useCallback(
    (layer: 0 | 1) => {
      loadedIdsRef.current[layer] = layerIds[layer]

      if (layerIds[layer] !== previewId || !previewId) {
        return
      }

      setActiveLayer(layer)
    },
    [layerIds, previewId]
  )

  if (!previewId) {
    return (
      <div className="text-muted-foreground grid h-full place-items-center text-sm">
        {emptyLabel}
      </div>
    )
  }

  return (
    <SlideViewport canvas={toPreviewCanvas(canvas)}>
      {([0, 1] as const).map((layer) => {
        const src = layerSrcs[layer]

        if (!src) {
          return null
        }

        return (
          <PreviewLayer
            canvas={canvas}
            isActive={activeLayer === layer}
            key={`${layer}-${src}`}
            layer={layer}
            onLoad={handleLoad}
            onMount={handleMount}
            src={src}
            title={`${titlePrefix} ${layer + 1}`}
          />
        )
      })}
    </SlideViewport>
  )
}

function CurrentSlidePreview({
  canvas,
  slidesPath,
  state,
}: {
  canvas: DeckCanvasConfig
  slidesPath: string
  state: PresenterSlideState | null
}) {
  return (
    <SlideErrorBoundary slideId={state?.slide.id ?? "current"}>
      <PreviewFrame
        canvas={canvas}
        previewId={state?.slide.id ?? null}
        slidesPath={slidesPath}
        step={state?.currentStep ?? 0}
        titlePrefix="Current slide preview"
      />
    </SlideErrorBoundary>
  )
}

// The preview is null on the last step of the last slide, and undefined until a
// deck connects.
function NextStepPreview({
  canvas,
  preview,
  slidesPath,
}: {
  canvas: DeckCanvasConfig
  preview: PresenterPreviewState | null | undefined
  slidesPath: string
}) {
  return (
    <SlideErrorBoundary slideId={preview?.id ?? "next"}>
      <PreviewFrame
        canvas={canvas}
        emptyLabel={preview === null ? "End of deck" : undefined}
        previewId={preview?.id ?? null}
        slidesPath={slidesPath}
        step={preview?.step ?? 0}
        titlePrefix="Next step preview"
      />
    </SlideErrorBoundary>
  )
}

// Null until the deck first connects, which starts it. After that only the
// presenter starts, pauses, or zeroes it.
interface TimerState {
  accumulatedMs: number
  runningSince: number | null
}

function timerElapsed(timer: TimerState, now: number) {
  return timer.runningSince === null
    ? timer.accumulatedMs
    : timer.accumulatedMs + now - timer.runningSince
}

const timerStorageKey = "deckard-presenter-timer"

// The timer outlives a reload of this window. Storage can be blocked, and the
// timer then lasts as long as the page does.
function readStoredTimer(): TimerState | null {
  try {
    const stored: unknown = JSON.parse(
      window.sessionStorage.getItem(timerStorageKey) ?? "null"
    )

    return stored as TimerState | null
  } catch {
    return null
  }
}

function storeTimer(timer: TimerState) {
  try {
    window.sessionStorage.setItem(timerStorageKey, JSON.stringify(timer))
  } catch {
    // Storage is blocked.
  }
}

// The console asks for the deck's state every second, because a closed tab says
// nothing. A move to the next slide or a reload can miss a request or two.
const requestMs = 1000
const maxUnanswered = 3

function ConnectMessage({ deckHref }: { deckHref?: string }) {
  return (
    <p className="text-muted-foreground text-sm" role="status">
      {deckHref ? (
        <Link
          className="text-foreground underline underline-offset-4"
          href={deckHref}
          target="_blank"
        >
          Open the deck
        </Link>
      ) : (
        "Open the deck"
      )}{" "}
      in this browser to connect.
    </p>
  )
}

// Stacked, a panel is as tall as what it holds. UI SDK writes the sizes inline.
const panelClass =
  "max-lg:flex-none! max-lg:overflow-visible! lg:min-h-0 lg:min-w-0"

function PanelHandle({ label }: { label: string }) {
  return (
    <ResizableHandle
      aria-label={label}
      className="bg-border/60 data-hovering:bg-ring data-dragging:bg-ring focus-visible:bg-ring focus-visible:ring-ring/50 transition-colors outline-none focus-visible:ring-3 data-[orientation=horizontal]:w-px data-[orientation=vertical]:h-px max-lg:hidden"
    />
  )
}

// A clicker sends arrow keys, and a handle left focused by a drag would take
// them for its own.
function releaseHandle(_: number[], { event }: ResizableLayoutCommitDetails) {
  if (
    event instanceof PointerEvent &&
    document.activeElement instanceof HTMLElement
  ) {
    document.activeElement.blur()
  }
}

function slidePosition(slide: SlideSummary | undefined, total: number) {
  if (!slide) {
    return null
  }

  if (slide.counted === false) {
    return "Not counted"
  }

  return `${slide.countedNumber ?? slide.number} / ${slide.countedTotal ?? total}`
}

export function PresenterConsole({
  canvas,
  deckHref,
  slidesPath = "/slides",
}: {
  canvas: DeckCanvasConfig
  /** The first slide, linked while no deck is connected. */
  deckHref?: string
  slidesPath?: string
}) {
  const previewAspectRatio = canvas.width / canvas.height
  const [state, setState] = useState<PresenterSlideState | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  // Unset until the page is live, because it is prerendered at build time.
  const [clock, setClock] = useState<Date | null>(null)
  const [timer, setTimer] = useState<TimerState | null>(null)
  const [notesFontSize, setNotesFontSize] = useState(1.5)
  const channelRef = useRef<BroadcastChannel | null>(null)
  // The deck tab this window follows: the last one that moved.
  const followedRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    setClock(new Date())
    setTimer(readStoredTimer())

    const interval = window.setInterval(() => {
      setClock(new Date())
    }, 1000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (timer) {
      storeTimer(timer)
    }
  }, [timer])

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      return
    }

    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    channelRef.current = channel
    let unanswered = 0

    function requestState() {
      if (unanswered >= maxUnanswered) {
        setIsConnected(false)
      }

      unanswered += 1
      channel.postMessage({
        type: "request-state",
      } satisfies PresenterChannelMessage)
    }

    function handleMessage(event: MessageEvent<PresenterChannelMessage>) {
      if (event.data?.type !== "slide-state") {
        return
      }

      // Every open tab answers. Another one takes over when it moves, or when
      // the one followed has stopped answering.
      if (
        event.data.isAnswer &&
        followedRef.current !== undefined &&
        event.data.from !== followedRef.current &&
        unanswered <= maxUnanswered
      ) {
        return
      }

      followedRef.current = event.data.from
      unanswered = 0
      setIsConnected(true)
      setState(event.data.payload)

      setTimer(
        (value) => value ?? { accumulatedMs: 0, runningSince: Date.now() }
      )
    }

    channel.addEventListener("message", handleMessage)
    requestState()
    const interval = window.setInterval(requestState, requestMs)

    return () => {
      clearInterval(interval)
      channel.removeEventListener("message", handleMessage)
      channel.close()
      channelRef.current = null
    }
  }, [])

  const isTimerRunning = Boolean(timer?.runningSince)
  const elapsed = formatElapsed(
    timer && clock ? timerElapsed(timer, clock.getTime()) : 0
  )
  const notesLineHeight = Number((notesFontSize * 1.45).toFixed(2))
  const flowItems = getFlowWindow(state)
  const position = slidePosition(state?.slide, state?.slides.length ?? 0)
  const canNavigatePrevious = Boolean(
    isConnected && state && (state.slide.number > 1 || state.currentStep > 0)
  )
  const canNavigateNext = Boolean(isConnected && state?.preview)

  const sendNavigationMessage = useCallback(
    (
      message: Extract<
        PresenterChannelMessage,
        | { type: "navigate-previous" }
        | { type: "navigate-next" }
        | { type: "navigate-to-slide" }
      >
    ) => {
      channelRef.current?.postMessage({ ...message, to: followedRef.current })
    },
    []
  )

  const goToPreviousStep = useCallback(() => {
    sendNavigationMessage({ type: "navigate-previous" })
  }, [sendNavigationMessage])

  const goToNextStep = useCallback(() => {
    sendNavigationMessage({ type: "navigate-next" })
  }, [sendNavigationMessage])

  const goToSlide = useCallback(
    (href: string) => {
      sendNavigationMessage({ href, type: "navigate-to-slide" })
    },
    [sendNavigationMessage]
  )

  // The deck's own keys, sent on to the deck.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const direction = deckKeyDirection(event)

      if (!direction) {
        return
      }

      event.preventDefault()

      if (direction === "previous") {
        goToPreviousStep()
      } else {
        goToNextStep()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [goToNextStep, goToPreviousStep])

  const toggleTimer = useCallback(() => {
    const now = Date.now()
    setClock(new Date(now))
    setTimer((value) =>
      value?.runningSince
        ? { accumulatedMs: timerElapsed(value, now), runningSince: null }
        : { accumulatedMs: value?.accumulatedMs ?? 0, runningSince: now }
    )
  }, [])

  const resetTimer = useCallback(() => {
    const now = Date.now()
    setClock(new Date(now))
    setTimer(
      (value) =>
        value && {
          accumulatedMs: 0,
          runningSince: value.runningSince === null ? null : now,
        }
    )
  }, [])

  const decreaseNotesFontSize = useCallback(() => {
    setNotesFontSize((value) => Number(Math.max(1, value - 0.125).toFixed(3)))
  }, [])

  const increaseNotesFontSize = useCallback(() => {
    setNotesFontSize((value) => Number(Math.min(4, value + 0.125).toFixed(3)))
  }, [])

  return (
    <main
      className="bg-background text-foreground flex min-h-svh flex-col lg:h-svh lg:overflow-hidden"
      data-deck-page=""
    >
      <h1 className="sr-only">Presenter view</h1>
      <header className="border-border/60 flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-5 py-3 sm:px-6">
        <div className="flex min-w-40 flex-1 items-center">
          {isConnected && state ? (
            <p className="flex min-w-0 items-baseline gap-3">
              <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
                {position}
              </span>
              <span className="truncate font-medium">{state.slide.title}</span>
            </p>
          ) : (
            <ConnectMessage deckHref={deckHref} />
          )}
        </div>

        <div className="flex items-center gap-1">
          <p
            className={`mr-2 text-2xl font-medium tracking-tight tabular-nums transition-colors ${
              isTimerRunning ? "text-foreground" : "text-muted-foreground"
            }`}
            title={isTimerRunning ? "Elapsed" : "Elapsed, paused"}
          >
            {elapsed}
          </p>
          <Button
            aria-label={isTimerRunning ? "Pause timer" : "Start timer"}
            onClick={toggleTimer}
            size="icon-sm"
            title={isTimerRunning ? "Pause timer" : "Start timer"}
            type="button"
            variant="ghost"
          >
            {isTimerRunning ? <Pause /> : <Play />}
          </Button>
          <Button
            aria-label="Reset timer"
            onClick={resetTimer}
            size="icon-sm"
            title="Reset timer"
            type="button"
            variant="ghost"
          >
            <RotateCcw />
          </Button>
        </div>

        <p
          className="text-muted-foreground min-w-[8ch] text-sm tabular-nums"
          title="Current time"
        >
          {clock ? formatClock(clock) : "\u00a0"}
        </p>

        <div className="text-muted-foreground flex items-center gap-1">
          <Button
            aria-label="Decrease presenter notes font size"
            onClick={decreaseNotesFontSize}
            size="icon-sm"
            title={`Notes at ${notesFontSize.toFixed(2)}rem`}
            type="button"
            variant="ghost"
          >
            <Minus />
          </Button>
          <span aria-hidden className="text-xs">
            Notes
          </span>
          <Button
            aria-label="Increase presenter notes font size"
            onClick={increaseNotesFontSize}
            size="icon-sm"
            title={`Notes at ${notesFontSize.toFixed(2)}rem`}
            type="button"
            variant="ghost"
          >
            <Plus />
          </Button>
        </div>
      </header>

      {/* Two columns on a wide screen, split where the presenter drags them.
          Narrower than that they stack into one the page scrolls, because a
          phone cannot hold both. */}
      <Resizable
        autoSaveId="deckard-presenter-columns"
        className="flex-1 max-lg:flex-col! lg:min-h-0"
        onLayoutCommit={releaseHandle}
      >
        <ResizablePanel
          className={panelClass}
          id="presenter-slide"
          minSize={40}
        >
          <Resizable
            autoSaveId="deckard-presenter-rows"
            className="max-lg:block! lg:h-full"
            onLayoutCommit={releaseHandle}
            orientation="vertical"
          >
            {/* On a wide screen the slide fits whatever the notes leave, measured
              off this box as a size container. */}
            <ResizablePanel
              className={cn(
                panelClass,
                "flex justify-center p-5 sm:p-6 lg:[container-type:size]"
              )}
              id="presenter-current"
              minSize={30}
            >
              <div
                className="bg-muted ring-border/60 relative w-full overflow-hidden ring-1 lg:w-[min(100cqw,calc(100cqh*var(--preview-aspect-ratio)))]"
                style={
                  {
                    "--preview-aspect-ratio": previewAspectRatio,
                    aspectRatio: previewAspectRatio,
                  } as CSSProperties
                }
              >
                <CurrentSlidePreview
                  canvas={canvas}
                  slidesPath={slidesPath}
                  state={state}
                />
              </div>
            </ResizablePanel>

            <PanelHandle label="Resize notes" />

            <ResizablePanel
              className={cn(
                panelClass,
                "border-border/60 min-h-48 px-5 py-5 max-lg:border-t sm:px-6 lg:min-h-0 lg:overflow-y-auto"
              )}
              defaultSize={30}
              id="presenter-notes"
              minSize={10}
              render={<section aria-label="Notes" />}
            >
              <p
                className="text-foreground max-w-[70ch] whitespace-pre-wrap"
                style={{
                  fontSize: `${notesFontSize}rem`,
                  lineHeight: `${notesLineHeight}rem`,
                }}
              >
                {state?.notes?.trim().length ? state.notes : ""}
              </p>
            </ResizablePanel>
          </Resizable>
        </ResizablePanel>

        <PanelHandle label="Resize the side column" />

        <ResizablePanel
          className={cn(
            panelClass,
            "border-border/60 flex flex-col gap-8 p-5 max-lg:border-t sm:p-6 lg:overflow-y-auto"
          )}
          defaultSize="22rem"
          id="presenter-side"
          maxSize={50}
          minSize={15}
          render={<aside />}
        >
          <div>
            <h2 className="text-muted-foreground text-xs">Next</h2>
            <div
              className="bg-muted ring-border/60 relative mt-2 w-full overflow-hidden ring-1"
              style={{ aspectRatio: previewAspectRatio }}
            >
              <NextStepPreview
                canvas={canvas}
                preview={state?.preview}
                slidesPath={slidesPath}
              />
            </div>
            {state?.preview ? (
              <p className="text-muted-foreground mt-2 truncate text-sm">
                {state.preview.id === state.slide.id
                  ? `Step ${state.preview.step + 1} of ${state.slide.stepCount}`
                  : state.preview.title}
              </p>
            ) : null}
          </div>

          <nav aria-label="Slides">
            <h2 className="text-muted-foreground text-xs">Slides</h2>
            <div className="-mx-2.5 mt-1">
              {flowItems.map((item) => (
                <FlowButton
                  disabled={!isConnected}
                  item={item}
                  key={item.href}
                  onSelect={goToSlide}
                />
              ))}
            </div>
          </nav>

          <div className="order-first flex items-center justify-between gap-3 lg:order-none lg:mt-auto">
            <Button
              className="gap-2"
              disabled={!canNavigatePrevious}
              onClick={goToPreviousStep}
              type="button"
              variant="ghost"
            >
              <ChevronLeft />
              Previous
            </Button>
            <Button
              className="gap-2"
              disabled={!canNavigateNext}
              onClick={goToNextStep}
              type="button"
              variant="outline"
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </ResizablePanel>
      </Resizable>
    </main>
  )
}
