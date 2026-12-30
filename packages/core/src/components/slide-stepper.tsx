"use client"

import { useRouter } from "next/navigation"
import type { MouseEvent, PointerEvent, ReactNode } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import type { SlideSummary } from "../deck/types"
import { isForThisDeck } from "../lib/deck-id"
import { deckKeyDirection, isInteractiveTarget } from "../lib/event-target"
import {
  finishRunningTransition,
  passClickThrough,
  transitionTypes,
} from "../lib/slide-transition"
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
import type { SlideStepEffect } from "../types/slides"

interface SlideStepContextValue {
  advance: () => void
  canAdvance: boolean
  canRetreat: boolean
  currentStep: number
  /** Another slide of the deck, by its address, with the transition between the two. */
  goTo: (href: string) => void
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

type Press = "next" | "previous"

// A press between leaving a slide and the next one landing waits here for the
// slide it was meant for. A move that has not landed within the limit stops
// holding presses back.
const landingLimitMs = 1000
const waitingPresses: Press[] = []
let landingBy: number | null = null

function holdPress(press: Press) {
  if (landingBy === null) {
    return false
  }

  if (performance.now() > landingBy) {
    cancelWaitingPresses()
    return false
  }

  waitingPresses.push(press)

  return true
}

// React takes the old slide's listeners off before it puts the new slide's on,
// and a transition leaves time for a key press between the two. A press the old
// slide did take arrives here with its default prevented.
function holdKeyPress(event: KeyboardEvent) {
  const press = deckKeyDirection(event)

  if (press && holdPress(press)) {
    event.preventDefault()
  }
}

function startMove() {
  landingBy = performance.now() + landingLimitMs
  window.addEventListener("keydown", holdKeyPress)
}

function endMove() {
  landingBy = null
  window.removeEventListener("keydown", holdKeyPress)
}

export function cancelWaitingPresses() {
  waitingPresses.length = 0
  endMove()
}

export function SlideStepper({
  children,
  href,
  stepCount = 0,
  initialStep = 0,
  readOnly = false,
  previousHref,
  nextHref,
  slides,
}: {
  children: ReactNode
  /** The slide's own address. Without it the slide always opens on `initialStep`. */
  href?: string
  stepCount?: number
  initialStep?: number
  readOnly?: boolean
  previousHref?: string
  nextHref?: string
  /** The deck, for the transition between two of its slides. Without it a move cuts. */
  slides?: SlideSummary[]
}) {
  const router = useRouter()

  const goTo = useCallback(
    (target: string) => {
      const [path] = target.split("?")
      const types = transitionTypes(
        slides?.find((slide) => slide.href === href),
        slides?.find((slide) => slide.href === path)
      )

      finishRunningTransition()

      if (href !== undefined && path !== href) {
        startMove()
      }

      if (types.length > 0) {
        router.push(target, { transitionTypes: types })
      } else {
        router.push(target)
      }
    },
    [href, router, slides]
  )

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

  // Layout effects from here on. React holds the others back until a transition
  // onto this slide is over, and a press in the meantime would reach the
  // listeners of the slide before it.
  useLayoutEffect(cancelBackwardsEntry, [])

  // A presenter preview is an iframe the console owns. It steps the frame in
  // place, so a step press does not load the slide document again.
  useLayoutEffect(() => {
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
    if (holdPress("previous")) {
      return true
    }

    if (canRetreat) {
      retreat()
      return true
    }

    if (previousHref) {
      enteringBackwards = previousHref
      goTo(previousHref)
      return true
    }

    return false
  }, [canRetreat, goTo, previousHref, retreat])

  const goNext = useCallback(() => {
    if (holdPress("next")) {
      return true
    }

    if (canAdvance) {
      advance()
      return true
    }

    if (nextHref) {
      goTo(nextHref)
      return true
    }

    return false
  }, [advance, canAdvance, goTo, nextHref])

  // This slide landed. It takes the presses that waited for it one at a time,
  // so a press can reveal a step and the one after it can leave the slide.
  useLayoutEffect(endMove, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: a press that revealed a step leaves both callbacks as they were, so the step is what brings up the next one
  useLayoutEffect(() => {
    if (readOnly) {
      return
    }

    const press = waitingPresses.shift()

    if (press === "next") {
      goNext()
    } else if (press === "previous") {
      goPrevious()
    }
  }, [currentStep, goNext, goPrevious, readOnly])

  useLayoutEffect(() => {
    if (readOnly) {
      return
    }

    window.addEventListener("click", passClickThrough)
    return () => window.removeEventListener("click", passClickThrough)
  }, [readOnly])

  const value = useMemo(
    () => ({
      advance,
      canAdvance,
      canRetreat,
      currentStep,
      goTo,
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
      goTo,
      readOnly,
      retreat,
      stepCount,
    ]
  )

  useLayoutEffect(() => {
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
  useLayoutEffect(() => {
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

  useLayoutEffect(() => {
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
        goTo(event.data.href)
      }
    }

    channel.addEventListener("message", handleMessage)

    return () => {
      channel.removeEventListener("message", handleMessage)
      channel.close()
    }
  }, [goNext, goPrevious, goTo, readOnly])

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
      goTo: () => undefined,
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
  effect = "fade",
  mountOnReveal = false,
}: {
  step: number
  children: ReactNode
  className?: string
  /** How the step arrives. A name of your own is styled through `data-slide-step-effect`. */
  effect?: SlideStepEffect
  mountOnReveal?: boolean
}) {
  const context = useSlideStepper()
  const isVisible = context ? step <= context.currentStep : true

  const effectAttributes = {
    "data-slide-step": isVisible ? "visible" : "hidden",
    "data-slide-step-effect": effect,
  }

  if (mountOnReveal && !isVisible) {
    return <div aria-hidden className={className} {...effectAttributes} />
  }

  return (
    <div
      aria-hidden={!isVisible}
      className={cn(!isVisible && "pointer-events-none", className)}
      inert={isVisible ? undefined : true}
      {...effectAttributes}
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
