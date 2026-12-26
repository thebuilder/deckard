"use client"

import { MonitorUp } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef } from "react"
import type { SlideSummary } from "../deck/types"
import { deckId } from "../lib/deck-id"
import { isTypingTarget } from "../lib/event-target"
import type {
  PresenterChannelMessage,
  PresenterSlideState,
} from "../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../types/presenter"
import { Button } from "../ui/button"
import { useSlideStepper } from "./slide-stepper"

interface PresenterSyncProps {
  enabled?: boolean
  next?: SlideSummary
  notes?: string
  slide: SlideSummary
  slides: SlideSummary[]
}

function resolvePreview({
  slide,
  currentStep,
  next,
}: {
  slide: SlideSummary
  currentStep: number
  next?: SlideSummary
}): PresenterSlideState["preview"] {
  if (slide.stepCount > 0 && currentStep < slide.stepCount - 1) {
    return {
      id: slide.id,
      step: currentStep + 1,
      title: slide.title,
    }
  }

  if (next) {
    return {
      id: next.id,
      step: 0,
      title: next.title,
    }
  }

  return null
}

function buildPresenterState({
  slide,
  slides,
  currentStep,
  notes,
  next,
}: PresenterSyncProps & {
  currentStep: number
}): PresenterSlideState {
  return {
    currentStep,
    notes,
    preview: resolvePreview({ currentStep, next, slide }),
    sentAt: Date.now(),
    slide,
    slides,
  }
}

export function PresenterSync({
  enabled,
  next,
  notes,
  slide,
  slides,
}: PresenterSyncProps) {
  const stepper = useSlideStepper()
  const channelRef = useRef<BroadcastChannel | null>(null)
  const currentStep = stepper?.currentStep ?? 0
  const state = useMemo(
    () =>
      buildPresenterState({
        currentStep,
        next,
        notes,
        slide,
        slides,
      }),
    [currentStep, next, notes, slide, slides]
  )
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    if (!enabled || typeof BroadcastChannel === "undefined") {
      return
    }

    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    channelRef.current = channel

    function handleMessage(event: MessageEvent<PresenterChannelMessage>) {
      if (event.data?.type !== "request-state") {
        return
      }

      channel.postMessage({
        from: deckId,
        isAnswer: true,
        payload: stateRef.current,
        type: "slide-state",
      } satisfies PresenterChannelMessage)
    }

    channel.addEventListener("message", handleMessage)

    return () => {
      channel.removeEventListener("message", handleMessage)
      channel.close()
      channelRef.current = null
    }
  }, [enabled])

  useEffect(() => {
    if (!(enabled && channelRef.current)) {
      return
    }

    channelRef.current.postMessage({
      from: deckId,
      payload: state,
      type: "slide-state",
    } satisfies PresenterChannelMessage)
  }, [enabled, state])

  return null
}

// A window opened a moment ago is on about:blank. One that shows an error page or
// another site does not say where it is.
function isShowing(target: Window, href: string) {
  try {
    const { pathname } = new URL(href, window.location.href)

    return new URL(target.location.href).pathname === pathname
  } catch {
    return false
  }
}

// An empty address finds the open presenter window without loading it again,
// which keeps its timer running.
function openPresenterWindow(href: string) {
  const presenterWindow = window.open(
    "",
    "slideshow-presenter",
    "popup=yes,width=1420,height=920,left=80,top=60"
  )

  if (!presenterWindow) {
    return
  }

  if (!isShowing(presenterWindow, href)) {
    presenterWindow.location.href = href
  }

  presenterWindow.focus()
}

export function PresenterKeyboardShortcut({
  enabled = true,
  href = "/presenter",
}: {
  enabled?: boolean
  href?: string
}) {
  useEffect(() => {
    if (!enabled) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== "p" ||
        isTypingTarget(event.target)
      ) {
        return
      }

      event.preventDefault()
      openPresenterWindow(href)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [enabled, href])

  return null
}

export function PresenterPopoutButton({
  href = "/presenter",
}: {
  href?: string
}) {
  const open = useCallback(() => openPresenterWindow(href), [href])

  return (
    <Button
      aria-label="Open presenter view"
      className="border-border/70 bg-background/80 dark:bg-background/80 text-muted-foreground hover:bg-accent/70 dark:hover:bg-accent/70 hover:text-foreground backdrop-blur-sm"
      onClick={open}
      size="icon-sm"
      title="Open presenter view"
      type="button"
      variant="outline"
    >
      <MonitorUp />
    </Button>
  )
}
