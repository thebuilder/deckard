import type { ReactNode } from "react"
import type { DeckPresentation, SlideSummary } from "../../deck/types"
import type {
  SlideBackgroundMode,
  SlideFooterMode,
  SlideHeaderMode,
  SlideLayoutMode,
  SlideMotionMode,
} from "../../types/slides"
import { SlideCanvas } from "./slide-canvas"
import { SlideCanvasFooter, SlideCanvasHeader } from "./slide-chrome"

interface ChromeState {
  isFullscreen: boolean
  showFooter: boolean
  showHeader: boolean
}

function resolveChrome({
  footerMode,
  headerMode,
  layout,
}: {
  footerMode: SlideFooterMode
  headerMode: SlideHeaderMode
  layout: SlideLayoutMode
}): ChromeState {
  const isFullscreen = layout === "fullscreen"

  return {
    isFullscreen,
    showFooter: footerMode !== "hidden",
    showHeader:
      headerMode === "visible" || (headerMode === "auto" && !isFullscreen),
  }
}

const noChromeSpace = "0px"

// The fullscreen frame reserves nothing, so slide content that has to clear the chrome reads these instead.
function chromeInset({ isFullscreen, showFooter, showHeader }: ChromeState) {
  if (!isFullscreen) {
    return { bottom: noChromeSpace, top: noChromeSpace }
  }

  return {
    bottom: showFooter ? "var(--slide-footer-space)" : noChromeSpace,
    top: showHeader ? "var(--slide-header-space)" : noChromeSpace,
  }
}

interface SlideFrameProps {
  background: SlideBackgroundMode
  children: ReactNode
  deck: DeckPresentation
  footerMode: SlideFooterMode
  headerMode: SlideHeaderMode
  layout: SlideLayoutMode
  motion: SlideMotionMode
  slide: SlideSummary
  slideCount: number
}

/** One slide on its canvas, with the header and footer it asked for. */
export function SlideFrame({
  background,
  children,
  deck,
  footerMode,
  headerMode,
  layout,
  motion,
  slide,
  slideCount,
}: SlideFrameProps) {
  const chrome = resolveChrome({ footerMode, headerMode, layout })

  return (
    <SlideCanvas
      background={background}
      canvas={deck.canvas}
      chromeInset={chromeInset(chrome)}
      footer={
        chrome.showFooter ? (
          <SlideCanvasFooter
            counted={slide.counted !== false}
            number={slide.countedNumber ?? slide.number}
            showProgress={deck.showProgress}
            total={slide.countedTotal ?? slideCount}
          />
        ) : null
      }
      header={
        chrome.showHeader ? (
          <SlideCanvasHeader
            brand={deck.title}
            brandHref={deck.titleHref}
            meta={deck.meta}
            title={slide.authoredTitle}
          />
        ) : null
      }
      layout={layout}
      motion={motion}
      theme={deck.theme}
    >
      {children}
    </SlideCanvas>
  )
}
