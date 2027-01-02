"use client"

import type { ResizableLayoutCommitDetails } from "@ui-sdk/react/resizable"
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react/resizable"
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react"
import Link from "next/link"
import type { CSSProperties, ReactNode } from "react"
import { useCallback, useEffect, useState } from "react"
import { slideCountLabel } from "../../deck/slide-summary"
import type { DeckCanvasConfig, SlideSummary } from "../../deck/types"
import { deckKeyDirection } from "../../lib/event-target"
import type { PresenterSlideState } from "../../types/presenter"
import { CurrentSlidePreview, NextStepPreview } from "./presenter-preview"
import { useDeckConnection } from "./use-deck-connection"
import { usePresenterTimer } from "./use-presenter-timer"

function formatClock(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    second: "2-digit",
  }).format(date)
}

function formatElapsed(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => value.toString().padStart(2, "0"))
    .join(":")
}

function getFlowWindow(state: PresenterSlideState | null) {
  if (!state) {
    return []
  }

  const currentIndex = state.slide.number - 1
  const start = Math.max(0, currentIndex - 2)
  const end = Math.min(state.slides.length - 1, currentIndex + 5)

  return state.slides.slice(start, end + 1).map((slide) => ({
    href: slide.href,
    isCurrent: slide.number === state.slide.number,
    label: slideCountLabel(slide),
    title: slide.title,
  }))
}

type FlowItem = ReturnType<typeof getFlowWindow>[number]

function FlowButton({
  disabled,
  item,
  onSelect,
}: {
  disabled: boolean
  item: FlowItem
  onSelect: (href: string) => void
}) {
  const handleClick = useCallback(() => {
    onSelect(item.href)
  }, [item.href, onSelect])

  return (
    <button
      aria-current={item.isCurrent ? "step" : undefined}
      data-deck-button="ghost"
      disabled={disabled}
      onClick={handleClick}
      type="button"
    >
      <span data-presenter-flow-number="">{item.label}</span>
      <span data-presenter-flow-title="">{item.title}</span>
    </button>
  )
}

function ConnectMessage({ deckHref }: { deckHref?: string }) {
  return (
    <p role="status">
      {deckHref ? (
        <Link href={deckHref} target="_blank">
          Open the deck
        </Link>
      ) : (
        "Open the deck"
      )}{" "}
      in this browser to connect.
    </p>
  )
}

// An icon button of the bar. Its label doubles as its title.
function BarButton({
  children,
  label,
  onClick,
  title = label,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  title?: string
}) {
  return (
    <button
      aria-label={label}
      data-deck-button="ghost"
      data-deck-button-icon=""
      onClick={onClick}
      title={title}
      type="button"
    >
      {children}
    </button>
  )
}

function PanelHandle({ label }: { label: string }) {
  return <ResizableHandle aria-label={label} data-presenter-handle="" />
}

// A clicker sends arrow keys, and a handle left focused by a drag would take
// them for its own.
function releaseHandle(_: number[], { event }: ResizableLayoutCommitDetails) {
  if (
    event instanceof PointerEvent &&
    document.activeElement instanceof HTMLElement
  ) {
    document.activeElement.blur()
  }
}

function slidePosition(slide: SlideSummary, total: number) {
  if (slide.counted === false) {
    return "Not counted"
  }

  return `${slide.countedNumber ?? slide.number} / ${slide.countedTotal ?? total}`
}

export function PresenterConsole({
  canvas,
  deckHref,
  slidesPath = "/slides",
}: {
  canvas: DeckCanvasConfig
  /** The first slide, linked while no deck is connected. */
  deckHref?: string
  slidesPath?: string
}) {
  const timer = usePresenterTimer()
  const { goNext, goPrevious, goToSlide, isConnected, state } =
    useDeckConnection(timer.start)
  const [notesFontSize, setNotesFontSize] = useState(1.5)

  const notesLineHeight = Number((notesFontSize * 1.45).toFixed(2))
  const notesSizeTitle = `Notes at ${notesFontSize.toFixed(2)}rem`
  const flowItems = getFlowWindow(state)
  const canGoPrevious = Boolean(
    isConnected && state && (state.slide.number > 1 || state.currentStep > 0)
  )
  const canGoNext = Boolean(isConnected && state?.preview)

  // The deck's own keys, sent on to the deck.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const direction = deckKeyDirection(event)

      if (!direction) {
        return
      }

      event.preventDefault()

      if (direction === "previous") {
        goPrevious()
      } else {
        goNext()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [goNext, goPrevious])

  const decreaseNotesFontSize = useCallback(() => {
    setNotesFontSize((value) => Number(Math.max(1, value - 0.125).toFixed(3)))
  }, [])

  const increaseNotesFontSize = useCallback(() => {
    setNotesFontSize((value) => Number(Math.min(4, value + 0.125).toFixed(3)))
  }, [])

  return (
    <main
      data-deck-page=""
      data-deck-presenter=""
      style={
        {
          "--preview-aspect-ratio": canvas.width / canvas.height,
        } as CSSProperties
      }
    >
      <h1 data-deck-hidden-text="">Presenter view</h1>
      <header data-presenter-bar="">
        <div data-presenter-status="">
          {isConnected && state ? (
            <p data-presenter-slide="">
              <span data-presenter-position="">
                {slidePosition(state.slide, state.slides.length)}
              </span>
              <span data-presenter-slide-title="">{state.slide.title}</span>
            </p>
          ) : (
            <ConnectMessage deckHref={deckHref} />
          )}
        </div>

        <div data-presenter-tools="">
          <p
            data-presenter-elapsed={timer.isRunning ? "running" : "paused"}
            title={timer.isRunning ? "Elapsed" : "Elapsed, paused"}
          >
            {formatElapsed(timer.elapsedMs)}
          </p>
          <BarButton
            label={timer.isRunning ? "Pause timer" : "Start timer"}
            onClick={timer.toggle}
          >
            {timer.isRunning ? <Pause /> : <Play />}
          </BarButton>
          <BarButton label="Reset timer" onClick={timer.reset}>
            <RotateCcw />
          </BarButton>
        </div>

        <p data-presenter-clock="" title="Current time">
          {timer.clock ? formatClock(timer.clock) : "\u00a0"}
        </p>

        <div data-presenter-notes-size="" data-presenter-tools="">
          <BarButton
            label="Decrease presenter notes font size"
            onClick={decreaseNotesFontSize}
            title={notesSizeTitle}
          >
            <Minus />
          </BarButton>
          <span aria-hidden>Notes</span>
          <BarButton
            label="Increase presenter notes font size"
            onClick={increaseNotesFontSize}
            title={notesSizeTitle}
          >
            <Plus />
          </BarButton>
        </div>
      </header>

      <Resizable
        autoSaveId="deckard-presenter-columns"
        data-presenter-columns=""
        onLayoutCommit={releaseHandle}
      >
        <ResizablePanel
          data-presenter-panel=""
          id="presenter-slide"
          minSize={40}
        >
          <Resizable
            autoSaveId="deckard-presenter-rows"
            data-presenter-rows=""
            onLayoutCommit={releaseHandle}
            orientation="vertical"
          >
            <ResizablePanel
              data-presenter-current=""
              data-presenter-panel=""
              id="presenter-current"
              minSize={30}
            >
              <div data-presenter-preview="">
                <CurrentSlidePreview
                  canvas={canvas}
                  slidesPath={slidesPath}
                  state={state}
                />
              </div>
            </ResizablePanel>

            <PanelHandle label="Resize notes" />

            <ResizablePanel
              data-presenter-notes=""
              data-presenter-panel=""
              defaultSize={30}
              id="presenter-notes"
              minSize={10}
              render={<section aria-label="Notes" />}
            >
              <p
                style={{
                  fontSize: `${notesFontSize}rem`,
                  lineHeight: `${notesLineHeight}rem`,
                }}
              >
                {state?.notes?.trim().length ? state.notes : ""}
              </p>
            </ResizablePanel>
          </Resizable>
        </ResizablePanel>

        <PanelHandle label="Resize the side column" />

        <ResizablePanel
          data-presenter-panel=""
          data-presenter-side=""
          defaultSize={25}
          id="presenter-side"
          maxSize={50}
          minSize={15}
          render={<aside />}
        >
          <div data-presenter-next="">
            <h2>Next</h2>
            <div data-presenter-preview="">
              <NextStepPreview
                canvas={canvas}
                preview={state?.preview}
                slidesPath={slidesPath}
              />
            </div>
            {state?.preview ? (
              <p>
                {state.preview.id === state.slide.id
                  ? `Step ${state.preview.step + 1} of ${state.slide.stepCount}`
                  : state.preview.title}
              </p>
            ) : null}
          </div>

          <nav aria-label="Slides">
            <h2>Slides</h2>
            <div data-presenter-flow="">
              {flowItems.map((item) => (
                <FlowButton
                  disabled={!isConnected}
                  item={item}
                  key={item.href}
                  onSelect={goToSlide}
                />
              ))}
            </div>
          </nav>

          <div data-presenter-move="">
            <button
              data-deck-button="ghost"
              disabled={!canGoPrevious}
              onClick={goPrevious}
              type="button"
            >
              <ChevronLeft />
              Previous
            </button>
            <button
              data-deck-button="outline"
              disabled={!canGoNext}
              onClick={goNext}
              type="button"
            >
              Next
              <ChevronRight />
            </button>
          </div>
        </ResizablePanel>
      </Resizable>
    </main>
  )
}
