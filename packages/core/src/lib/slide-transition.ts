import type { SlideSummary } from "../deck/types"

type Direction = "back" | "next"

/** On every move between two slides, whatever the slide itself does. */
const moveType = "deckard-move"

function slideType(name: string, direction: Direction) {
  return `deckard-${name}-${direction}`
}

/**
 * What a move between two slides is tagged with, for React to match against the
 * class maps below. A transition belongs to the later of the two slides, so
 * going back over a boundary plays the one that crossed it. An untagged move
 * cuts. That is every move under reduced motion, and in a browser that cannot
 * end a transition early: it would hold up a presenter who presses again.
 */
export function transitionTypes(
  from: SlideSummary | undefined,
  to: SlideSummary | undefined
): string[] {
  if (
    !(from && to) ||
    from.number === to.number ||
    !("activeViewTransition" in document) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return []
  }

  const direction = to.number > from.number ? "next" : "back"
  const name = (direction === "next" ? to : from).transition ?? "none"

  return name === "none" ? [moveType] : [moveType, slideType(name, direction)]
}

/**
 * The view transition classes the slide takes for each tag. Both slides of a
 * move build the same map, because it covers the whole deck.
 */
export function slideTransitionClasses(
  slides: Pick<SlideSummary, "transition">[]
): Record<string, string> {
  const classes: Record<string, string> = { default: "none" }

  for (const { transition: name } of slides) {
    if (name && name !== "none") {
      classes[slideType(name, "next")] = `slide-transition slide-${name}`
      classes[slideType(name, "back")] =
        `slide-transition slide-${name} slide-${name}-back`
    }
  }

  return classes
}

export const magicMoveClasses: Record<string, string> = {
  default: "none",
  [moveType]: "slide-transition slide-magic-move",
}

/** The text of a code block, whose lines travel on their own. */
export const magicCodeClasses: Record<string, string> = {
  default: "none",
  [moveType]: "slide-transition slide-magic-code",
}

function runningTransition() {
  return (document as { activeViewTransition?: ViewTransition | null })
    .activeViewTransition
}

/**
 * Jumps a running transition to its end, and resolves once it is over. React
 * holds the next slide back until then, so a presenter who presses again would
 * wait for it. Returns nothing when no transition is running.
 */
export function finishRunningTransition(): Promise<unknown> | undefined {
  const running = runningTransition()

  if (!running) {
    return
  }

  // Skipping one that has not started rejects it, which React reports as an
  // error, so it starts first.
  running.ready.then(
    () => running.skipTransition(),
    () => undefined
  )

  return running.finished
}

const moving = "[data-slide-canvas], [data-deck-controls]"

/**
 * A browser does not hit test what a transition is moving, so a click on the
 * slide or the controls lands on the page behind them. This ends the transition
 * and hands the click to the element it was aimed at.
 */
export function passClickThrough(event: MouseEvent) {
  const { clientX, clientY, isTrusted, target } = event
  const finished = isTrusted ? finishRunningTransition() : undefined

  if (!(finished && target instanceof Element)) {
    return
  }

  const pass = () => {
    const aimedAt = document.elementFromPoint(clientX, clientY)

    if (aimedAt?.closest(moving) && !target.closest(moving)) {
      aimedAt.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          view: window,
        })
      )
    }
  }

  finished.then(pass, pass)
}
