"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { isCapturing } from "../../deck/capture"
import type { MotionFieldHandle } from "../../lib/motion-field"
import type { SlideMotionField } from "../../types/slides"
import { useIsPresenterPreview } from "./slide-context"
import { useSlideViewParams } from "./slide-view-params"

interface SlideMotionBackgroundProps {
  field: SlideMotionField
  /** What a deck or a slide asked for, before the automatic reasons. */
  frozen?: boolean
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery)

  query.addEventListener("change", onChange)

  return () => query.removeEventListener("change", onChange)
}

function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches
}

function subscribeToNothing() {
  return () => undefined
}

// Frozen is what the server renders and what hydration agrees on, so a field
// starts still and takes a commit to decide it may move.
function frozenOnTheServer() {
  return true
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    readReducedMotion,
    frozenOnTheServer
  )
}

function useCapturing() {
  return useSyncExternalStore(
    subscribeToNothing,
    isCapturing,
    frozenOnTheServer
  )
}

/**
 * The canvas a theme paints a slide background in. It sits over whatever the
 * theme painted on `.slide-background`, which is what a viewer sees while the
 * runtime loads, when WebGL 2 is unavailable, and when the context is lost.
 *
 * The canvas mounts only once the slide knows its URL and knows it is not a
 * presenter preview. Until then, and in every presenter preview, the painted
 * background is the slide and the runtime is never fetched.
 *
 * The runtime is fetched on mount rather than imported, so a deck whose theme
 * declares no motion background never loads it.
 */
export function SlideMotionBackground({
  field,
  frozen = false,
}: SlideMotionBackgroundProps) {
  const params = useSlideViewParams()
  // A thumbnail in the overview is a preview the URL knows nothing about.
  const isPreview = useIsPresenterPreview() || params.isPresenterPreview

  if (!params.isResolved || isPreview) {
    return null
  }

  return <MotionFieldCanvas field={field} frozen={frozen} />
}

function MotionFieldCanvas({
  field,
  frozen = false,
}: SlideMotionBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const handleRef = useRef<MotionFieldHandle | null>(null)
  const reducedMotion = useReducedMotion()
  const capturing = useCapturing()
  const isFrozen = frozen || reducedMotion || capturing

  const optionsRef = useRef({ field, frozen: isFrozen })

  // Declared before the effect that starts the runtime, so the options it reads
  // when the chunk lands are the current ones rather than the mounting ones.
  useEffect(() => {
    optionsRef.current = { field, frozen: isFrozen }
    handleRef.current?.refresh(optionsRef.current)
  }, [field, isFrozen])

  useEffect(() => {
    const canvas = canvasRef.current
    let cancelled = false

    if (!canvas) {
      return
    }

    import("../../lib/motion-field")
      .then(({ startMotionField }) => {
        if (cancelled) {
          return
        }

        handleRef.current = startMotionField(canvas, optionsRef.current)
      })
      .catch(() => {
        // The chunk never arrived. The painted background is the slide.
      })

    return () => {
      cancelled = true
      handleRef.current?.stop()
      handleRef.current = null
    }
  }, [])

  // The background layer above it already carries aria-hidden, and the canvas
  // is focusable, so it must not carry one of its own.
  return <canvas data-slide-motion={field} ref={canvasRef} />
}
