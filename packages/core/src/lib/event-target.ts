const interactive =
  "a, button, input, textarea, select, summary, details, [role='button'], [contenteditable='true'], [data-step-ignore-click='true']"

// Places that answer the arrow keys themselves, or cover the slide.
const keyOwners =
  "[role='dialog'], [role='alertdialog'], [data-step-ignore-click='true']"

// Element rather than HTMLElement, so the icon inside a button counts: a click
// on it lands on an SVG path.
export function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && target.closest(interactive) !== null
}

export function isKeyOwner(target: EventTarget | null) {
  return target instanceof Element && target.closest(keyOwners) !== null
}

export function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input, textarea, select"))
  )
}

const previousKeys = ["ArrowLeft", "ArrowUp", "PageUp"]
const nextKeys = ["ArrowRight", "ArrowDown", "PageDown", " "]
const zoomKeys = ["+", "=", "-", "_"]
const zoomCodes = ["Equal", "Minus", "NumpadAdd", "NumpadSubtract"]

/**
 * Which way a key press moves the deck, if it does. Space on a focused control
 * is left to press the control, so one press never does two things.
 */
export function deckKeyDirection(
  event: KeyboardEvent
): "next" | "previous" | undefined {
  const { target } = event

  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    zoomKeys.includes(event.key) ||
    zoomCodes.includes(event.code) ||
    isTypingTarget(target) ||
    isKeyOwner(target) ||
    (event.key === " " && isInteractiveTarget(target))
  ) {
    return undefined
  }

  if (previousKeys.includes(event.key)) {
    return "previous"
  }

  return nextKeys.includes(event.key) ? "next" : undefined
}
