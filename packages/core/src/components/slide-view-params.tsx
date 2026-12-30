"use client"

import { useSearchParams } from "next/navigation"
import { Suspense, useLayoutEffect, useSyncExternalStore } from "react"

interface SlideViewParams {
  /** The slide these were read for. A slide that is mounting still sees the last one's. */
  href?: string
  isPresenterPreview: boolean
  isResolved: boolean
  step: number
}

const unresolvedParams: SlideViewParams = {
  isPresenterPreview: false,
  isResolved: false,
  step: 0,
}

let currentParams = unresolvedParams
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return currentParams
}

function getServerSnapshot() {
  return unresolvedParams
}

function publish(next: SlideViewParams) {
  if (
    next.href === currentParams.href &&
    next.isPresenterPreview === currentParams.isPresenterPreview &&
    next.isResolved === currentParams.isResolved &&
    next.step === currentParams.step
  ) {
    return
  }

  currentParams = next

  for (const listener of listeners) {
    listener()
  }
}

function parseStep(value: string | null) {
  if (!value) {
    return 0
  }

  const parsed = Number.parseInt(value, 10)

  if (Number.isNaN(parsed) || parsed < 0) {
    return 0
  }

  return parsed
}

// A store rather than context: everything that reads the URL has to sit beside the
// slide, not above it, or the Suspense bail-out would take the slide out of the
// prerendered shell with it.
export function useSlideViewParams() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

function SlideViewParamsReader({ href }: { href?: string }) {
  const searchParams = useSearchParams()
  const isPresenterPreview = searchParams.get("presenterPreview") === "1"
  const step = parseStep(searchParams.get("step"))

  // Before the first paint, so a slide opened on a step does not transition in
  // on another one.
  useLayoutEffect(() => {
    publish({ href, isPresenterPreview, isResolved: true, step })
  }, [href, isPresenterPreview, step])

  return null
}

export function SlideViewParamsBoundary({ href }: { href?: string }) {
  return (
    <Suspense fallback={null}>
      <SlideViewParamsReader href={href} />
    </Suspense>
  )
}
