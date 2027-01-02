"use client"

import type { ReactNode } from "react"
import type { SlideSummary } from "../../deck/types"
import { OverviewShortcut } from "../controls/overview-controls"
import {
  PresenterKeyboardShortcut,
  PresenterSync,
} from "../controls/presenter-controls"
import { SlideContextProvider } from "./slide-context"
import { SlideStepper } from "./slide-stepper"
import {
  SlideViewParamsBoundary,
  useSlideViewParams,
} from "./slide-view-params"

interface SlideShellRuntimeProps {
  children: ReactNode
  controls?: ReactNode
  controlsHidden?: boolean
  initialStep?: number
  next?: SlideSummary
  notes?: string
  overviewHref?: string
  presenterEnabled?: boolean
  presenterHref?: string
  previous?: SlideSummary
  readOnly?: boolean
  slide: SlideSummary
  slides: SlideSummary[]
}

export function SlideShellRuntime({
  children,
  controls,
  controlsHidden = false,
  initialStep = 0,
  next,
  notes,
  overviewHref,
  presenterEnabled = true,
  presenterHref = "/presenter",
  previous,
  readOnly = false,
  slide,
  slides,
}: SlideShellRuntimeProps) {
  const params = useSlideViewParams()
  const isPreview = params.isPresenterPreview
  const isReadOnly = readOnly || isPreview || !params.isResolved
  const urlStep = params.href === slide.href ? params.step : 0
  const isPresenterLive = presenterEnabled && !isReadOnly

  return (
    <SlideStepper
      href={slide.href}
      initialStep={urlStep || initialStep}
      nextHref={next?.href}
      previousHref={previous?.href}
      readOnly={isReadOnly}
      slides={slides}
      stepCount={slide.stepCount}
    >
      <SlideContextProvider
        isPresenterPreview={isPreview}
        title={slide.authoredTitle}
      >
        {/* A touchscreen with no pointer to reveal the controls docks them in a
            row under the slide, so the shell stacks the two and centres them.
            The root drops its sideways overscroll, which Chrome turns into a
            history step on a touchscreen, so a swipe pages the deck once. */}
        <div
          data-deck-page=""
          data-deck-shell=""
          data-slide-chrome={isPreview || controlsHidden ? "hidden" : undefined}
        >
          <SlideViewParamsBoundary href={slide.href} />
          <PresenterSync
            enabled={isPresenterLive}
            next={next}
            notes={notes}
            slide={slide}
            slides={slides}
          />
          <PresenterKeyboardShortcut
            enabled={isPresenterLive}
            href={presenterHref}
          />
          {overviewHref && !isReadOnly ? (
            <OverviewShortcut href={overviewHref} slideId={slide.id} />
          ) : null}

          {children}

          {controls}
        </div>
      </SlideContextProvider>
    </SlideStepper>
  )
}
