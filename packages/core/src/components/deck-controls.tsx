"use client"

import { ArrowLeft, ArrowRight, ChevronUp } from "lucide-react"
import { useRouter } from "next/navigation"
import type { ReactNode, RefObject } from "react"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { isCapturing } from "../deck/capture"
import type { SlideSummary } from "../deck/types"
import { cn } from "../lib/utils"
import { Button } from "../ui/button"
import { SlideshowColorModeToggle } from "./color-mode-toggle"
import { OverviewButton } from "./overview-controls"
import { PresenterPopoutButton } from "./presenter-controls"
import { SlideCommandCenter } from "./slide-command-center"
import { useSlideStepper } from "./slide-stepper"
import { useSlideViewParams } from "./slide-view-params"

// A preview and a PDF page carry the deck, not the tooling to drive it.
const controlsHiddenClass = "group-data-[slide-chrome=hidden]/shell:hidden"

// Browser pixels from the cluster, not canvas pixels: this is a hit area for a
// hand, so it stays the same size whatever the deck is scaled to.
const revealDistance = 160

// How long the cluster stays up after the pointer last moved anywhere in the
// window, and after the deck first mounts on a page load.
const idleHideMs = 2500

// A hybrid laptop has a trackpad and a touchscreen, and (pointer: coarse) names
// only the primary one. any-pointer asks per capability: a coarse pointer
// anywhere earns the handle, a fine pointer anywhere earns the pointer reveal,
// so a hybrid gets both. Either that or hover earns the reveal, because a
// headless engine can report one of them missing while still delivering
// pointermove.
//
// A machine whose primary pointer is coarse, a phone or a tablet, has nothing to
// reveal the cluster with, so it docks the cluster in a row under the slide and
// keeps it up. The layout half of that is the pointer-coarse: classes here and in
// the shell, so it holds from the first paint.
const touchQuery = "(any-pointer: coarse)"
const dockedQuery = "(pointer: coarse)"
const finePointerQuery = "(any-pointer: fine)"
const hoverQuery = "(hover: hover)"

// Kept at module scope because the cluster remounts on every slide navigation.
// The deadline carries a reveal earned by movement across the navigation it
// caused, the last position lets a new mount see a pointer resting near the
// corner, and the intro flag keeps the first-mount reveal to one per page load.
let lastPointerPosition: { x: number; y: number } | null = null
let activeUntil = 0
let hasIntroduced = false

// Which of Previous and Next the keyboard was on when a move took the cluster
// away, so the next one can hand the focus back. Someone pressing Next with the
// keyboard would otherwise start from the top of the page on every slide. A
// click is left out: focus holds the cluster up, and it has to hide again.
let focusedMove: string | null = null

/** Forgets what the cluster remembers across navigations, as a page load does. */
export function resetDeckControlsMemory() {
  lastPointerPosition = null
  activeUntil = 0
  hasIntroduced = false
  focusedMove = null
}

function useMediaQuery(query: string, serverValue: boolean) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)

      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    [query]
  )

  const read = useCallback(() => window.matchMedia(query).matches, [query])

  return useSyncExternalStore(subscribe, read, () => serverValue)
}

function isPointerNear(anchor: RefObject<HTMLElement | null>) {
  const node = anchor.current

  if (!(node && lastPointerPosition)) {
    return false
  }

  const box = node.getBoundingClientRect()
  const { x, y } = lastPointerPosition
  const dx = Math.max(box.left - x, 0, x - box.right)
  const dy = Math.max(box.top - y, 0, y - box.bottom)

  return Math.hypot(dx, dy) <= revealDistance
}

// Any non-touch pointer movement in the window raises the cluster until the
// pointer has been still for idleHideMs. Touch moves are left to the handle.
// When the time runs out the cluster measures the last pointer position once,
// and stays up while the pointer rests within revealDistance of it. The first
// mount on a page load raises it for the same window once the slide has read
// its URL, except while the page is captured: a screenshot of the canvas would
// photograph the controls over its corner.
function usePointerReveal(
  anchor: RefObject<HTMLElement | null>,
  enabled: boolean,
  canIntroduce: boolean
) {
  const [isRevealed, setIsRevealed] = useState(
    // The server never sets activeUntil, and Next refuses to prerender a
    // component that reads the clock.
    () => enabled && activeUntil > 0 && Date.now() < activeUntil
  )

  // A layout effect, so a mount that finds the pointer resting near the corner
  // paints revealed on its first frame.
  useLayoutEffect(() => {
    if (!enabled) {
      setIsRevealed(false)
      return
    }

    let timer = 0

    function expire() {
      const remaining = activeUntil - Date.now()

      if (remaining > 0) {
        timer = window.setTimeout(expire, remaining)
      } else if (isPointerNear(anchor)) {
        timer = window.setTimeout(expire, idleHideMs)
      } else {
        timer = 0
        setIsRevealed(false)
      }
    }

    function reveal() {
      setIsRevealed(true)

      if (timer === 0) {
        timer = window.setTimeout(expire, activeUntil - Date.now())
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") {
        return
      }

      lastPointerPosition = { x: event.clientX, y: event.clientY }
      activeUntil = Date.now() + idleHideMs
      reveal()
    }

    if (canIntroduce && !hasIntroduced) {
      hasIntroduced = true

      if (!isCapturing()) {
        activeUntil = Date.now() + idleHideMs
      }
    }

    if (Date.now() < activeUntil || isPointerNear(anchor)) {
      reveal()
    } else {
      setIsRevealed(false)
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })

    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      clearTimeout(timer)
    }
  }, [anchor, canIntroduce, enabled])

  return isRevealed
}

// Focus rather than :focus-visible: a control that has taken focus has to be
// visible, whether the focus came from Tab, a script, or assistive tech.
function useFocusWithin(anchor: RefObject<HTMLElement | null>) {
  const [hasFocus, setHasFocus] = useState(false)

  useEffect(() => {
    const node = anchor.current

    if (!node) {
      return
    }

    function handleFocusIn() {
      setHasFocus(true)
    }

    function handleFocusOut(event: FocusEvent) {
      const nextTarget = event.relatedTarget

      if (nextTarget instanceof Node && anchor.current?.contains(nextTarget)) {
        return
      }

      setHasFocus(false)
    }

    node.addEventListener("focusin", handleFocusIn)
    node.addEventListener("focusout", handleFocusOut)

    return () => {
      node.removeEventListener("focusin", handleFocusIn)
      node.removeEventListener("focusout", handleFocusOut)
    }
  }, [anchor])

  return hasFocus
}

function useKeepFocus(anchor: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const node = anchor.current
    const move = focusedMove
    focusedMove = null

    if (move && document.activeElement === document.body) {
      node
        ?.querySelector<HTMLElement>(`[data-deck-move="${move}"]`)
        ?.focus({ preventScroll: true })
    }

    return () => {
      const focused = node?.querySelector<HTMLElement>(
        "[data-deck-move]:focus-visible"
      )

      focusedMove = focused?.dataset.deckMove ?? null
    }
  }, [anchor])
}

interface DeckControlsProps {
  /** A deck's own control, first in the cluster and revealed with it. */
  accessory?: ReactNode
  currentNumber: number
  deckTitle: string
  next?: SlideSummary
  overviewHref?: string
  presenterHref?: string
  previous?: SlideSummary
  showColorModeToggle: boolean
  slides: SlideSummary[]
}

export function DeckControls({
  accessory,
  currentNumber,
  deckTitle,
  next,
  overviewHref,
  presenterHref,
  previous,
  showColorModeToggle,
  slides,
}: DeckControlsProps) {
  const router = useRouter()
  const stepper = useSlideStepper()
  const anchor = useRef<HTMLElement | null>(null)
  const hasTouch = useMediaQuery(touchQuery, false)
  const isDocked = useMediaQuery(dockedQuery, false)
  const hasFinePointer = useMediaQuery(finePointerQuery, true)
  const canHover = useMediaQuery(hoverQuery, true)
  const canPoint = hasFinePointer || canHover
  const params = useSlideViewParams()
  const isPointerRevealed = usePointerReveal(
    anchor,
    canPoint,
    params.isResolved
  )
  const isFocused = useFocusWithin(anchor)
  useKeepFocus(anchor)
  const [isCommandOpen, setIsCommandOpen] = useState(false)
  const [isPinned, setIsPinned] = useState(false)

  const previousHref = previous?.href
  const nextHref = next?.href
  const currentSlide = slides[currentNumber - 1]

  const goPrevious = useCallback(() => {
    if (stepper?.previous()) {
      return
    }

    if (previousHref) {
      router.push(previousHref)
    }
  }, [previousHref, router, stepper])

  const goNext = useCallback(() => {
    if (stepper?.next()) {
      return
    }

    if (nextHref) {
      router.push(nextHref)
    }
  }, [nextHref, router, stepper])

  const togglePinned = useCallback(() => {
    setIsPinned((pinned) => !pinned)
  }, [])

  const hasPrevious = Boolean(previousHref || stepper?.canRetreat)
  const hasNext = Boolean(nextHref || stepper?.canAdvance)
  const isRevealed =
    isDocked || isPointerRevealed || isFocused || isCommandOpen || isPinned

  return (
    <nav
      aria-label="Deck controls"
      className={cn(
        "pointer-events-none absolute right-0 bottom-0 z-50 flex items-center gap-2 p-3 sm:p-4 print:hidden pointer-coarse:static pointer-coarse:justify-end",
        controlsHiddenClass
      )}
      data-deck-controls=""
      data-deck-controls-revealed={isRevealed ? "" : undefined}
      ref={anchor}
    >
      {hasTouch && !isDocked ? (
        <Button
          aria-expanded={isRevealed}
          aria-label={isRevealed ? "Hide deck controls" : "Show deck controls"}
          className="border-border/70 bg-background/80 deck-dark:bg-background/80 text-muted-foreground pointer-events-auto backdrop-blur-sm pointer-coarse:hidden"
          onClick={togglePinned}
          size="icon-sm"
          type="button"
          variant="outline"
        >
          <ChevronUp
            className={cn(
              "transition-transform motion-reduce:transition-none",
              isRevealed && "rotate-180"
            )}
          />
        </Button>
      ) : null}

      <div
        className={cn(
          "flex items-center gap-2 transition-[opacity,transform] duration-150 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none",
          isRevealed
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0 pointer-coarse:pointer-events-auto pointer-coarse:translate-y-0 pointer-coarse:opacity-100"
        )}
        data-deck-controls-cluster=""
      >
        {accessory}
        <SlideCommandCenter
          currentNumber={currentNumber}
          deckTitle={deckTitle}
          onOpenChange={setIsCommandOpen}
          slides={slides}
        />
        {overviewHref && currentSlide ? (
          <OverviewButton href={overviewHref} slideId={currentSlide.id} />
        ) : null}
        {presenterHref ? <PresenterPopoutButton href={presenterHref} /> : null}
        {showColorModeToggle ? <SlideshowColorModeToggle /> : null}

        {/* aria-disabled, so a button someone is on keeps the focus when the
            deck reaches its end. */}
        <Button
          aria-disabled={!hasPrevious}
          aria-label="Previous slide"
          className="border-border/70 bg-background/80 deck-dark:bg-background/80 text-muted-foreground hover:bg-accent/70 deck-dark:hover:bg-accent/70 hover:text-foreground backdrop-blur-sm"
          data-deck-move="previous"
          onClick={goPrevious}
          size="icon-sm"
          title="Previous slide"
          type="button"
          variant="outline"
        >
          <ArrowLeft />
        </Button>

        <Button
          aria-disabled={!hasNext}
          aria-label="Next slide"
          className="backdrop-blur-sm"
          data-deck-move="next"
          onClick={goNext}
          size="icon-sm"
          title="Next slide"
          type="button"
          variant="default"
        >
          <ArrowRight />
        </Button>
      </div>
    </nav>
  )
}
