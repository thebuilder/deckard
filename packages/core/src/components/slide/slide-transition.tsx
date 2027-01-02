"use client"

import type { ComponentType, ReactNode } from "react"
import * as React from "react"
import { useMemo } from "react"
import type { SlideSummary } from "../../deck/types"
import {
  magicMoveClasses,
  slideTransitionClasses,
} from "../../lib/slide-transition"
import { useIsPresenterPreview } from "./slide-context"

interface ViewTransitionProps {
  children: ReactNode
  default: string
  name?: string
  share?: Record<string, string> | string
}

// Read off the namespace: React carries it from 19.3 and Next's own copy from
// 16.3, and a deck on an older one renders the children and cuts.
const { ViewTransition } = React as {
  ViewTransition?: ComponentType<ViewTransitionProps>
}

/** The boundary the slide moves in. One per page, around the canvas. */
export function SlideTransitionBoundary({
  children,
  slides,
}: {
  children: ReactNode
  slides: SlideSummary[]
}) {
  const share = useMemo(() => slideTransitionClasses(slides), [slides])

  if (!ViewTransition) {
    return children
  }

  return (
    <ViewTransition default="none" name="deckard-slide" share={share}>
      {children}
    </ViewTransition>
  )
}

/** An element that travels to the one with the same `name` on the next slide. */
export function CarriedElement({
  children,
  classes = magicMoveClasses,
  name,
}: {
  children: ReactNode
  classes?: Record<string, string>
  name: string | undefined
}) {
  // The overview draws every slide on one page, where a name would repeat.
  const isPreview = useIsPresenterPreview()

  if (!ViewTransition) {
    return children
  }

  return (
    <ViewTransition
      default="none"
      name={isPreview ? undefined : name}
      share={isPreview ? "none" : classes}
    >
      {children}
    </ViewTransition>
  )
}

/**
 * Carries an element from one slide to the next. Wrap one element on each slide
 * and give both the same `id`: it travels from the first place and size to the
 * second.
 */
export function MagicMove({
  children,
  id,
}: {
  children: ReactNode
  /** Unique on its slide, and the same on both. */
  id: string
}) {
  return <CarriedElement name={`deckard-move-${id}`}>{children}</CarriedElement>
}
