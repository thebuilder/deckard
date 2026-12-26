"use client"

import { useRouter } from "next/navigation"
import type { MouseEvent, PointerEvent, ReactNode } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { isForThisDeck } from "../lib/deck-id"
import { deckKeyDirection, isInteractiveTarget } from "../lib/event-target"
import { cn } from "../lib/utils"
import type {
  PresenterChannelMessage,
  PresenterPreviewReadyMessage,
  PresenterPreviewStepMessage,
} from "../types/presenter"
import {
  PRESENTER_CHANNEL_NAME,
  PRESENTER_PREVIEW_READY_MESSAGE,
  PRESENTER_PREVIEW_STEP_MESSAGE,
} from "../types/presenter"

interface SlideStepContextValue {
  advance: () => void
  canAdvance: boolean
  canRetreat: boolean
  currentStep: number
  isReadOnly: boolean
  /** The next step, or the next slide once the steps run out. */
  next: () => boolean
  /** The previous step, or the end of the previous slide. */
  previous: () => boolean
  retreat: () => void
  stepCount: number
}

const SlideStepContext = createContext<SlideStepContextValue | null>(null)

// A swipe is a horizontal flick, in browser pixels: long enough not to be a
// tap, mostly sideways so a vertical drag never pages, and quick enough not to
// be a slow drag over the slide.
const swipeDistance = 50
const swipeRatio = 1.5
const swipeMaxMs = 800

// Phones run their own back and forward gestures from the screen edges, so a
// touch that starts there is left to the system rather than paging twice.
const systemEdgeGutter = 24

// Content that scrolls sideways keeps the swipe, the way a link keeps the tap.
function isInsideHorizontalScroller(target: EventTarget | null) {
  let node = target instanceof Element ? target : null

  while (node && node !== document.documentElement) {
    if (node.scrollWidth > node.clientWidth) {
      const { overflowX } = window.getComputedStyle(node)

      if (overflowX === "auto" || overflowX === "scroll") {
        return true
      }
    }

    node = node.parentElement
  }

  return false
}

function isIgnoredSwipeStart(event: TouchEvent) {
  const touch = event.touches.item(0)

  return (
    event.touches.length !== 1 ||
    !touch ||
    touch.clientX < systemEdgeGutter ||
    touch.clientX > window.innerWidth - systemEdgeGutter ||
    // A pinch-zoomed page pans sideways under the finger.
    (window.visualViewport?.scale ?? 1) > 1 ||
    // The slide, not a dialog or the controls laid over it.
    !(
      event.target instanceof Element &&
      event.target.closest("[data-slide-viewport]")
    ) ||
    isInteractiveTarget(event.target) ||
    isInsideHorizontalScroller(event.target)
  )
}

export function useSlideStepper() {
  return useContext(SlideStepContext)
}

// The slide the deck is moving back into. The next stepper to mount reads it, so
// that slide opens on its last step, and a jump to the same slide does not.
let enteringBackwards: string | null = null

export function cancelBackwardsEntry() {
  enteringBackwards = null
}

export function SlideStepper({
  children,
  href,
  stepCount = 0,
  initialStep = 0,
  readOnly = false,
  previousHref,
  nextHref,
}: {
  children: ReactNode
  /** The slide's own address. Without it the slide always opens on `initialStep`. */
  href?: string
  stepCount?: number
  initialStep?: number
  readOnly?: boolean
  previousHref?: string
  nextHref?: string
}) {
  const router = useRouter()
  const maxStepIndex = Math.max(stepCount - 1, 0)
  const clampedInitialStep = Math.max(0, Math.min(initialStep, maxStepIndex))
  const [appliedInitialStep, setAppliedInitialStep] =
    useState(clampedInitialStep)
  const [currentStep, setCurrentStep] = useState(() =>
    href !== undefined && href === enteringBackwards
      ? maxStepIndex
      : clampedInitialStep
  )

  if (appliedInitialStep !== clampedInitialStep) {
    setAppliedInitialStep(clampedInitialStep)
    setCurrentStep(clampedInitialStep)
  }

  useEffect(cancelBackwardsEntry, [])

  // A presenter preview is an iframe the console owns. It steps the frame in
  // place, so a step press does not load the slide document again.
  useEffect(() => {
    if (!readOnly) {
      return
    }

    function onMessage(event: MessageEvent<PresenterPreviewStepMessage>) {
      if (
        event.origin !== window.location.origin ||
        event.data?.type !== PRESENTER_PREVIEW_STEP_MESSAGE ||
        typeof event.data.step !== "number"
      ) {
        return
      }

      setCurrentStep(Math.max(0, Math.min(event.data.step, maxStepIndex)))
    }

    window.addEventListener("message", onMessage)

    if (window.parent !== window) {
      window.parent.postMessage(
        {
          type: PRESENTER_PREVIEW_READY_MESSAGE,
        } satisfies PresenterPreviewReadyMessage,
        window.location.origin
      )
    }

    return () => window.removeEventListener("message", onMessage)
  }, [maxStepIndex, readOnly])

  const canAdvance = !readOnly && stepCount > 0 && currentStep < maxStepIndex
  const canRetreat = !readOnly && stepCount > 0 && currentStep > 0

  const advance = useCallback(() => {
    if (readOnly) {
      return
    }

    setCurrentStep((step) => Math.min(step + 1, maxStepIndex))
  }, [maxStepIndex, readOnly])

  const retreat = useCallback(() => {
    if (readOnly) {
      return
    }

    setCurrentStep((step) => Math.max(step - 1, 0))
  }, [readOnly])

  const goPrevious = useCallback(() => {
    if (canRetreat) {
      retreat()
      return true
    }

    if (previousHref) {
      enteringBackwards = previousHref
      router.push(previousHref)
      return true
    }

    return false
  }, [canRetreat, previousHref, retreat, router])

  const goNext = useCallback(() => {
    if (canAdvance) {
      advance()
      return true
    }

    if (nextHref) {
      router.push(nextHref)
      return true
    }

    return false
  }, [advance, canAdvance, nextHref, router])

  const value = useMemo(
    () => ({
      advance,
      canAdvance,
      canRetreat,
      currentStep,
      isReadOnly: readOnly,
      next: goNext,
      previous: goPrevious,
      retreat,
      stepCount,
    }),
    [
      advance,
      canAdvance,
      canRetreat,
      currentStep,
      goNext,
      goPrevious,
      readOnly,
      retreat,
      stepCount,
    ]
  )

  useEffect(() => {
    if (readOnly) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      const direction = deckKeyDirection(event)

      if (!direction) {
        return
      }

      if (direction === "previous" ? goPrevious() : goNext()) {
        event.preventDefault()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [goNext, goPrevious, readOnly])

  // Passive and observe-only: the browser keeps its own scrolling and zooming,
  // and a finished horizontal swipe pages the deck the way an arrow key does.
  useEffect(() => {
    if (readOnly) {
      return
    }

    let start: { time: number; x: number; y: number } | null = null

    function onTouchStart(event: TouchEvent) {
      const touch = event.touches.item(0)

      start =
        touch && !isIgnoredSwipeStart(event)
          ? { time: event.timeStamp, x: touch.clientX, y: touch.clientY }
          : null
    }

    function onTouchMove(event: TouchEvent) {
      if (event.touches.length > 1) {
        start = null
      }
    }

    function onTouchCancel() {
      start = null
    }

    function onTouchEnd(event: TouchEvent) {
      const touch = event.changedTouches.item(0)
      const origin = start
      start = null

      if (!(origin && touch) || event.timeStamp - origin.time > swipeMaxMs) {
        return
      }

      const dx = touch.clientX - origin.x
      const dy = touch.clientY - origin.y

      if (
        Math.abs(dx) < swipeDistance ||
        Math.abs(dx) < Math.abs(dy) * swipeRatio
      ) {
        return
      }

      if (dx < 0) {
        goNext()
      } else {
        goPrevious()
      }
    }

    const options = { passive: true }

    window.addEventListener("touchstart", onTouchStart, options)
    window.addEventListener("touchmove", onTouchMove, options)
    window.addEventListener("touchend", onTouchEnd, options)
    window.addEventListener("touchcancel", onTouchCancel, options)

    return () => {
      window.removeEventListener("touchstart", onTouchStart)
      window.removeEventListener("touchmove", onTouchMove)
      window.removeEventListener("touchend", onTouchEnd)
      window.removeEventListener("touchcancel", onTouchCancel)
    }
  }, [goNext, goPrevious, readOnly])

  useEffect(() => {
    if (readOnly || typeof BroadcastChannel === "undefined") {
      return
    }

    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)

    function handleMessage(event: MessageEvent<PresenterChannelMessage>) {
      if (!isForThisDeck(event.data)) {
        return
      }

      if (event.data?.type === "navigate-previous") {
        goPrevious()
        return
      }

      if (event.data?.type === "navigate-next") {
        goNext()
        return
      }

      if (event.data?.type === "navigate-to-slide") {
        router.push(event.data.href)
      }
    }

    channel.addEventListener("message", handleMessage)

    return () => {
      channel.removeEventListener("message", handleMessage)
      channel.close()
    }
  }, [goNext, goPrevious, readOnly, router])

  return (
    <SlideStepContext.Provider value={value}>
      {children}
    </SlideStepContext.Provider>
  )
}

// A slide held on one step, with nothing listening for keys, swipes, or the
// presenter: a thumbnail, or the slide the overview stands in for.
export function HeldSlideStep({
  children,
  step,
  stepCount,
}: {
  children: ReactNode
  step: number
  stepCount: number
}) {
  const value = useMemo(
    () => ({
      advance: () => undefined,
      canAdvance: false,
      canRetreat: false,
      currentStep: step,
      isReadOnly: true,
      next: () => false,
      previous: () => false,
      retreat: () => undefined,
      stepCount,
    }),
    [step, stepCount]
  )

  return (
    <SlideStepContext.Provider value={value}>
      {children}
    </SlideStepContext.Provider>
  )
}

export function SlideStep({
  step,
  children,
  className,
  mountOnReveal = false,
}: {
  step: number
  children: ReactNode
  className?: string
  mountOnReveal?: boolean
}) {
  const context = useSlideStepper()
  const isVisible = context ? step <= context.currentStep : true

  if (mountOnReveal && !isVisible) {
    return <div aria-hidden className={className} />
  }

  return (
    <div
      aria-hidden={!isVisible}
      className={cn(
        "transition-opacity duration-300 ease-out",
        !isVisible && "pointer-events-none opacity-0",
        className
      )}
      inert={isVisible ? undefined : true}
    >
      {children}
    </div>
  )
}

// A drag across a 3D scene or a chart, or over text to select it, fires a click
// on release. It does not move the deck.
const dragTolerance = 6

function isDragOrSelection(
  event: MouseEvent,
  pressedAt: { x: number; y: number } | null
) {
  if (window.getSelection()?.isCollapsed === false) {
    return true
  }

  return (
    pressedAt !== null &&
    Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) >
      dragTolerance
  )
}

export function SlideStepAdvanceArea({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const context = useSlideStepper()
  const pressedAt = useRef<{ x: number; y: number } | null>(null)

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      pressedAt.current = { x: event.clientX, y: event.clientY }
    },
    []
  )

  const handleClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (
        !context ||
        context.isReadOnly ||
        isInteractiveTarget(event.target) ||
        isDragOrSelection(event, pressedAt.current)
      ) {
        return
      }

      context.next()
    },
    [context]
  )

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: click-to-advance surface wraps arbitrary slide content, so it cannot be an interactive element
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: click-to-advance surface wraps arbitrary slide content, so it cannot be an interactive element
    // biome-ignore lint/a11y/useKeyWithClickEvents: stepping is already bound to arrow, page, and space keys on the window
    <div
      className={className}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
    >
      {children}
    </div>
  )
}
