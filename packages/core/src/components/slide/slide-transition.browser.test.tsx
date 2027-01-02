import { act, addTransitionType, startTransition } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SlideSummary } from "../../deck/types"
import {
  finishRunningTransition,
  transitionTypes,
} from "../../lib/slide-transition"
import { MovingCodeLines } from "./moving-code"
import { SlideContextProvider } from "./slide-context"
import { MagicMove, SlideTransitionBoundary } from "./slide-transition"

import "../../../styles.css"

function summary(number: number, transition?: string): SlideSummary {
  return {
    href: `/slides/${number}`,
    id: String(number),
    number,
    stepCount: 0,
    title: `Slide ${number}`,
    transition,
  }
}

const slides = [summary(1, "fade"), summary(2, "push"), summary(3, "none")]
const [first, second, third] = slides

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await finishRunningTransition()
  root.unmount()
  container.remove()
  vi.restoreAllMocks()
})

describe("transitionTypes", () => {
  it("takes the transition of the later slide, whichever way the deck moves", () => {
    expect(transitionTypes(first, second)).toContain("deckard-push-next")
    expect(transitionTypes(second, first)).toContain("deckard-push-back")
  })

  it("tags a move onto a slide without a transition for MagicMove alone", () => {
    expect(transitionTypes(second, third)).toEqual(["deckard-move"])
  })

  it("tags nothing when the deck stays on the slide", () => {
    expect(transitionTypes(second, second)).toEqual([])
    expect(transitionTypes(undefined, second)).toEqual([])
  })

  it("tags nothing under reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
    } as MediaQueryList)

    expect(transitionTypes(first, second)).toEqual([])
  })
})

const versions: Record<number, string[]> = {
  1: ["open {", "old", "}"],
  2: ["open {", "new", "  if {", "  }", "}"],
  3: ["other"],
}

function toLines(texts: string[]) {
  return texts.map((text) => ({
    html: text.trim(),
    indent: "",
    text: text.trim(),
  }))
}

const lines = Object.fromEntries(
  Object.entries(versions).map(([number, texts]) => [number, toLines(texts)])
)

function Slide({
  isPreview = false,
  number,
}: {
  isPreview?: boolean
  number: number
}) {
  return (
    <SlideContextProvider isPresenterPreview={isPreview}>
      <SlideTransitionBoundary key={number} slides={slides}>
        <div style={{ height: 200, position: "relative", width: 300 }}>
          <MagicMove id="mark">
            <div style={{ height: 20 * number, width: 20 * number }} />
          </MagicMove>
          <MovingCodeLines id="code" lines={lines[number]} />
        </div>
      </SlideTransitionBoundary>
    </SlideContextProvider>
  )
}

// The names the browser is animating once the move from one slide to the other
// has started, or nothing when it never starts.
async function move(from: SlideSummary, to: SlideSummary, isPreview = false) {
  const start = vi.spyOn(document, "startViewTransition")

  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  act(() => root.render(<Slide isPreview={isPreview} number={from.number} />))
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })

  startTransition(() => {
    for (const type of transitionTypes(from, to)) {
      addTransitionType(type)
    }

    root.render(<Slide isPreview={isPreview} number={to.number} />)
  })

  await vi.waitUntil(
    () => {
      // WebKit renders no frame here unless one is asked for.
      requestAnimationFrame(() => undefined)

      return container.querySelector<HTMLElement>(
        `[style*="width: ${20 * to.number}px"]`
      )
    },
    { timeout: 5000 }
  )

  const transition = start.mock.results[0]?.value as ViewTransition | undefined
  await transition?.ready

  return document
    .getAnimations()
    .map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? "")
}

describe("a move between two slides", () => {
  it("animates the slide, and carries the element both slides name", async () => {
    const animated = await move(first, second)

    expect(animated).toContain("::view-transition-new(deckard-slide)")
    expect(animated).toContain("::view-transition-group(deckard-move-mark)")
  })

  it("carries the element over a cut", async () => {
    const animated = await move(second, third)

    expect(animated).not.toContain("::view-transition-new(deckard-slide)")
    expect(animated).toContain("::view-transition-group(deckard-move-mark)")
  })

  it("carries nothing in a preview", async () => {
    const animated = await move(first, second, true)

    expect(animated.join(" ")).not.toContain("deckard-move-mark")
    expect(animated.join(" ")).not.toContain("deckard-code-")
  })

  it("carries the lines two versions of a code block share", async () => {
    const groups = (await move(first, second)).filter((name) =>
      name.startsWith("::view-transition-group(deckard-code-")
    )

    // "open {" and the last "}", and nothing for the lines that differ.
    expect(new Set(groups).size).toBe(2)
  })
})
