import { act } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import type { SlideSummary } from "../../deck/types"
import { pushed } from "../__fixtures__/next-navigation"
import { DeckControls } from "../controls/deck-controls"
import { SlideShellRuntime } from "./slide-shell-runtime"
import { useSlideStepper } from "./slide-stepper"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

function summary(number: number, stepCount: number): SlideSummary {
  return {
    href: `/slides/${number}`,
    id: String(number),
    number,
    stepCount,
    title: `Slide ${number}`,
  }
}

const slides = [summary(1, 3), summary(2, 3), summary(3, 0)]

let container: HTMLDivElement
let root: Root
let rendered: number[]

function StepRecorder() {
  rendered.push(useSlideStepper()?.currentStep ?? -1)

  return null
}

function render(number: number) {
  const slide = slides[number - 1]
  const previous = slides[number - 2]
  const next = slides[number]

  act(() => {
    root.render(
      <SlideShellRuntime
        controls={
          <DeckControls
            currentNumber={number}
            deckTitle="Test deck"
            next={next}
            previous={previous}
            showColorModeToggle={false}
            slides={slides}
          />
        }
        key={slide.href}
        next={next}
        previous={previous}
        slide={slide}
        slides={slides}
      >
        <StepRecorder />
      </SlideShellRuntime>
    )
  })
}

function setQuery(search: string) {
  window.history.replaceState(null, "", `${window.location.pathname}${search}`)
}

function press(key: string) {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key })
    )
  })
}

function clickPrevious() {
  act(() => {
    container
      .querySelector<HTMLButtonElement>('button[aria-label="Previous slide"]')
      ?.click()
  })
}

beforeEach(() => {
  pushed.length = 0
  rendered = []
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  setQuery("")
})

describe("the step a slide opens on", () => {
  it("comes from ?step, clamped to the slide", () => {
    setQuery("?step=1")
    render(1)
    expect(rendered.at(-1)).toBe(1)

    act(() => root.unmount())
    root = createRoot(container)
    setQuery("?step=999")
    render(1)
    expect(rendered.at(-1)).toBe(2)
  })

  it("does not carry ?step over to the next slide", () => {
    setQuery("?step=2")
    render(1)

    setQuery("")
    rendered = []
    render(2)

    expect(new Set(rendered)).toEqual(new Set([0]))
  })

  it("is the last one when the deck moves back into the slide", () => {
    render(3)
    press("ArrowLeft")
    expect(pushed).toEqual(["/slides/2"])

    rendered = []
    render(2)
    expect(new Set(rendered)).toEqual(new Set([2]))

    press("ArrowLeft")
    expect(rendered.at(-1)).toBe(1)
  })

  it("is the last one after the previous button", () => {
    render(2)
    clickPrevious()
    expect(pushed).toEqual(["/slides/1"])

    rendered = []
    render(1)
    expect(new Set(rendered)).toEqual(new Set([2]))
  })

  it("is the first one on a jump, even after an earlier move back", () => {
    render(3)
    press("ArrowLeft")
    render(1)
    expect(rendered.at(-1)).toBe(0)

    render(2)
    expect(rendered.at(-1)).toBe(0)
  })
})
