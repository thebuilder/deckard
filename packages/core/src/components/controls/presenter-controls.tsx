"use client"

import { useShortcut } from "@ui-sdk/react/shortcuts"
import { MonitorUp } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef } from "react"
import type { SlideSummary } from "../../deck/types"
import { deckId } from "../../lib/deck-id"
import type {
  PresenterChannelMessage,
  PresenterSlideState,
} from "../../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../../types/presenter"
import { useSlideStepper } from "../slide/slide-stepper"
import { ControlButton } from "./control-button"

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
  const open = useCallback(() => openPresenterWindow(href), [href])
  useShortcut(enabled ? "p" : null, open)

  return null
}

export function PresenterPopoutButton({
  href = "/presenter",
}: {
  href?: string
}) {
  const open = useCallback(() => openPresenterWindow(href), [href])

  return (
    <ControlButton label="Open presenter view" onClick={open} shortcut="p">
      <MonitorUp />
    </ControlButton>
  )
}
