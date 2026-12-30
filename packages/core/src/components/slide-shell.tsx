import type { CSSProperties, ReactNode } from "react"
import { canSwitchColorMode } from "../deck/theme"
import type {
  DeckCanvasConfig,
  DeckPresentation,
  SlideSummary,
} from "../deck/types"
import type {
  SlideBackgroundMode,
  SlideFooterMode,
  SlideHeaderMode,
  SlideLayoutMode,
  SlideMotionMode,
} from "../types/slides"
import { DeckControls } from "./deck-controls"
import { SlideErrorBoundary } from "./slide-error-boundary"
import { SlideFrame } from "./slide-frame"
import { SlidePrefetch } from "./slide-prefetch"
import { SlideShellRuntime } from "./slide-shell-runtime"
import { SlideStepAdvanceArea } from "./slide-stepper"
import { SlideTransitionBoundary } from "./slide-transition"
import { SlideViewport } from "./slide-viewport"
import { StaticMediaBoundary } from "./static-media-boundary"

interface SlideShellProps {
  background?: SlideBackgroundMode
  children: ReactNode
  /** A deck's own control, rendered first in the deck controls cluster. */
  controlsAccessory?: ReactNode
  controlsHidden?: boolean
  deck: DeckPresentation
  footerMode?: SlideFooterMode
  freezeMedia?: boolean
  headerMode?: SlideHeaderMode
  initialStep?: number
  layout?: SlideLayoutMode
  motion?: SlideMotionMode
  next?: SlideSummary
  notes?: string
  prefetch?: SlideSummary[]
  presenterEnabled?: boolean
  previous?: SlideSummary
  readOnly?: boolean
  slide: SlideSummary
  slides: SlideSummary[]
}

// The viewport keeps the canvas margin on every side, so the stage carries it too.
function stageAspectRatio({ height, margin, width }: DeckCanvasConfig) {
  const gutter = margin > 0 ? margin * 2 : 0

  return `${width + gutter} / ${height + gutter}`
}

export function SlideShell({
  background = "default",
  children,
  controlsAccessory,
  controlsHidden = false,
  deck,
  footerMode = "visible",
  freezeMedia = false,
  headerMode = "auto",
  initialStep = 0,
  layout = "default",
  motion = "auto",
  next,
  notes,
  prefetch,
  presenterEnabled = true,
  previous,
  readOnly = false,
  slide,
  slides,
}: SlideShellProps) {
  return (
    <SlideShellRuntime
      controls={
        <DeckControls
          accessory={controlsAccessory}
          currentNumber={slide.number}
          deckTitle={deck.title}
          next={next}
          overviewHref={deck.overviewHref}
          presenterHref={deck.presenterHref}
          previous={previous}
          showColorModeToggle={canSwitchColorMode(deck.theme)}
          slides={slides}
        />
      }
      controlsHidden={controlsHidden}
      initialStep={initialStep}
      next={next}
      notes={notes}
      overviewHref={deck.overviewHref}
      presenterEnabled={presenterEnabled && deck.presenterHref !== undefined}
      presenterHref={deck.presenterHref}
      previous={previous}
      readOnly={readOnly}
      slide={slide}
      slides={slides}
    >
      <SlidePrefetch slides={prefetch} />

      {/* The whole shell, or on a touchscreen a box shaped like the canvas
          that shrinks to leave the docked controls their row. The ratio applies
          only there: on an absolutely placed box it overrides the bottom inset. */}
      <div
        className="absolute inset-0 pointer-coarse:relative pointer-coarse:aspect-(--slide-stage-ratio) pointer-coarse:min-h-0 pointer-coarse:w-full"
        data-slide-stage=""
        style={
          {
            "--slide-stage-ratio": stageAspectRatio(deck.canvas),
          } as CSSProperties
        }
      >
        <SlideViewport canvas={deck.canvas}>
          <SlideTransitionBoundary slides={slides}>
            <SlideFrame
              background={background}
              deck={deck}
              footerMode={footerMode}
              headerMode={headerMode}
              layout={layout}
              motion={motion}
              slide={slide}
              slideCount={slides.length}
            >
              <SlideStepAdvanceArea className="h-full w-full">
                <StaticMediaBoundary
                  activePath={slide.href}
                  className="h-full w-full"
                  enabled={freezeMedia}
                >
                  <div className="h-full w-full">
                    <SlideErrorBoundary slideId={slide.id}>
                      {children}
                    </SlideErrorBoundary>
                  </div>
                </StaticMediaBoundary>
              </SlideStepAdvanceArea>
            </SlideFrame>
          </SlideTransitionBoundary>
        </SlideViewport>
      </div>
    </SlideShellRuntime>
  )
}
