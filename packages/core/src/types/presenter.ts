import type { SlideSummary } from "../deck/types"

export const PRESENTER_CHANNEL_NAME = "slideshow-presenter-sync"

export const PRESENTER_PREVIEW_STEP_MESSAGE = "deckard-preview-step"

// Posted straight into a preview iframe, so a step press moves the frame that
// is already loaded instead of fetching the slide document again.
export interface PresenterPreviewStepMessage {
  step: number
  type: typeof PRESENTER_PREVIEW_STEP_MESSAGE
}

export const PRESENTER_PREVIEW_READY_MESSAGE = "deckard-preview-ready"

// Posted by a preview frame once it listens for steps. The console answers with
// the current one, which may have moved on while the frame loaded.
export interface PresenterPreviewReadyMessage {
  type: typeof PRESENTER_PREVIEW_READY_MESSAGE
}

export interface PresenterPreviewState {
  id: string
  step: number
  title: string
}

export interface PresenterSlideState {
  currentStep: number
  notes?: string
  preview: PresenterPreviewState | null
  sentAt: number
  slide: SlideSummary
  slides: SlideSummary[]
}

export type PresenterChannelMessage =
  | {
      type: "request-state"
    }
  | {
      type: "slide-state"
      payload: PresenterSlideState
      /** The deck tab that sent it. */
      from?: string
      /** Set on an answer to "request-state", and not on a move. */
      isAnswer?: boolean
    }
  | {
      type: "navigate-previous"
      /** The deck tab to move. Without it every tab does. */
      to?: string
    }
  | {
      type: "navigate-next"
      to?: string
    }
  | {
      type: "navigate-to-slide"
      href: string
      to?: string
    }
