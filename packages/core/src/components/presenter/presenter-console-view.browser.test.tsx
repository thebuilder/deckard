import { act } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import type { SlideSummary } from "../../deck/types"
import type {
  PresenterChannelMessage,
  PresenterSlideState,
} from "../../types/presenter"
import {
  PRESENTER_CHANNEL_NAME,
  PRESENTER_PREVIEW_READY_MESSAGE,
} from "../../types/presenter"
import { PresenterConsole } from "./presenter-console-view"

import "../../../styles.css"

const canvas = {
  fit: "contain",
  height: 1080,
  margin: 0,
  mode: "fixed",
  width: 1920,
} as const

// The stored start is 65 seconds back, and the test takes a moment.
const justOverAMinute = /^00:01:0[5-9]$/u

function summary(number: number): SlideSummary {
  return {
    href: `/slides/${number}`,
    id: String(number),
    number,
    stepCount: 0,
    title: `Slide ${number}`,
  }
}

const slides = [summary(1), summary(2), summary(3)]

// The console renders into this page, so the previews would load the test
// server's own document. An empty one keeps them quiet.
const slidesPath = "about:blank#"

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function actNow(work: () => void) {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

  try {
    act(work)
  } finally {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
  }
}

let container: HTMLDivElement
let root: Root
let deck: BroadcastChannel
let received: PresenterChannelMessage["type"][]

function deckState(currentStep: number): PresenterSlideState {
  return {
    currentStep,
    preview: { id: "3", step: 0, title: "Slide 3" },
    slide: slides[1],
    slides,
  }
}

function send(message: PresenterChannelMessage) {
  deck.postMessage(message)
}

// Stands in for the slideshow tab: answers the console's request for state and
// records the navigation it sends back.
function connectDeck() {
  deck = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
  received = []

  deck.addEventListener(
    "message",
    (event: MessageEvent<PresenterChannelMessage>) => {
      if (event.data.type === "request-state") {
        deck.postMessage({
          payload: deckState(0),
          type: "slide-state",
        } satisfies PresenterChannelMessage)
        return
      }

      received.push(event.data.type)
    }
  )
}

function button(label: string) {
  const node = container.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`
  )

  if (!node) {
    throw new Error(`PresenterConsole did not render a ${label} button`)
  }

  return node
}

function elapsed() {
  return container.querySelector('[title^="Elapsed"]')?.textContent
}

function press(key: string, target: EventTarget = document.body) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key })
  )
}

async function mountConsole() {
  actNow(() => {
    root.render(
      <PresenterConsole
        canvas={canvas}
        deckHref="/slides/1"
        slidesPath={slidesPath}
      />
    )
  })

  await vi.waitFor(() => {
    if (!container.textContent?.includes("Slide 2")) {
      throw new Error("PresenterConsole has not heard from the deck yet")
    }
  })
}

beforeEach(async () => {
  await page.viewport(1280, 800)
  window.localStorage.clear()
  connectDeck()
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  actNow(() => root.unmount())
  container.remove()
  deck.close()
  window.sessionStorage.clear()
  vi.useRealTimers()
})

describe("PresenterConsole", () => {
  it("sends the arrow keys to the deck while one of its buttons has focus", async () => {
    await mountConsole()

    const reset = button("Reset timer")
    reset.focus()
    press("ArrowRight", reset)
    press("ArrowLeft", reset)

    await expect
      .poll(() => received)
      .toEqual(["navigate-next", "navigate-previous"])
  })

  it("leaves Space on a focused button to the button", async () => {
    await mountConsole()

    const reset = button("Reset timer")
    reset.focus()
    press(" ", reset)
    press(" ")

    await expect.poll(() => received).toEqual(["navigate-next"])
  })

  it("keeps the previews silent and out of the focus order", async () => {
    await mountConsole()

    const frames = [...container.querySelectorAll("iframe")]

    expect(frames.length).toBeGreaterThan(0)

    for (const frame of frames) {
      expect(frame.getAttribute("allow")).toBe("autoplay 'none'")
      expect(frame.inert).toBe(true)
    }
  })

  it("pauses, resets, and resumes the timer", async () => {
    await mountConsole()

    actNow(() => button("Pause timer").click())
    const paused = elapsed()
    await wait(1100)
    expect(elapsed()).toBe(paused)

    actNow(() => button("Reset timer").click())
    expect(elapsed()).toBe("00:00:00")

    actNow(() => button("Start timer").click())
    await expect.poll(() => elapsed(), { timeout: 2500 }).toBe("00:00:01")
  })

  it("keeps the timer running across a reload of the window", async () => {
    window.sessionStorage.setItem(
      "deckard-presenter-timer",
      JSON.stringify({ accumulatedMs: 0, runningSince: Date.now() - 65_000 })
    )

    await mountConsole()
    expect(elapsed()).toMatch(justOverAMinute)

    actNow(() => button("Pause timer").click())
    const paused = elapsed()

    actNow(() => root.unmount())
    root = createRoot(container)
    await mountConsole()

    expect(elapsed()).toBe(paused)
  })

  it("moves the notes, and not the deck, with the keys on their handle", async () => {
    const moves: PresenterChannelMessage[] = []
    deck.addEventListener("message", ({ data }) => {
      if (data.type !== "request-state") {
        moves.push(data)
      }
    })
    await mountConsole()

    const handle = container.querySelector<HTMLElement>(
      '[aria-label="Resize notes"]'
    )
    const size = () => Number(handle?.ariaValueNow)

    await vi.waitUntil(() => size() === 70)
    handle?.focus()
    await userEvent.keyboard("{ArrowUp}")

    expect(size()).toBeLessThan(70)
    expect(moves).toEqual([])
  })

  it("stacks the slide, the notes, and the side column in a narrow window", async () => {
    await mountConsole()
    const notes = container.querySelector("[data-presenter-notes]")
    const side = container.querySelector("[data-presenter-side]")
    const isBelow = () =>
      (side?.getBoundingClientRect().top ?? 0) >=
      (notes?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY)

    expect(isBelow()).toBe(false)
    await page.viewport(800, 800)
    await expect.poll(isBelow).toBe(true)
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(800)
  })

  it("prerenders the same markup whatever time the build runs at", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T09:15:00Z"))
    const morning = renderToString(<PresenterConsole canvas={canvas} />)
    vi.setSystemTime(new Date("2026-01-01T17:42:31Z"))

    expect(renderToString(<PresenterConsole canvas={canvas} />)).toBe(morning)
  })

  it("puts a preview on the current step once the slide in it is ready", async () => {
    await mountConsole()

    const frame = container.querySelector<HTMLIFrameElement>(
      'iframe[title^="Current"]'
    )
    const posted = vi.fn()

    if (!frame?.contentWindow) {
      throw new Error("PresenterConsole rendered no current slide preview")
    }

    send({ payload: deckState(1), type: "slide-state" })
    await wait(100)
    vi.spyOn(frame.contentWindow, "postMessage").mockImplementation(posted)

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: PRESENTER_PREVIEW_READY_MESSAGE },
        origin: window.location.origin,
        source: frame.contentWindow,
      })
    )

    expect(posted).toHaveBeenCalledWith(
      expect.objectContaining({ step: 1 }),
      window.location.origin
    )
  })

  it("asks for the deck, once, until one connects", () => {
    deck.close()
    actNow(() => {
      root.render(<PresenterConsole canvas={canvas} deckHref="/slides/1" />)
    })

    const link = container.querySelector<HTMLAnchorElement>("a")

    expect(link?.getAttribute("href")).toBe("/slides/1")
    expect(container.textContent).toContain("in this browser to connect")
    expect(container.textContent).not.toContain("End of deck")
    expect(container.textContent).not.toContain("Waiting")
  })

  it("stays with one of two open decks until the other one moves", async () => {
    const moves: PresenterChannelMessage[] = []
    const answer = (from: string, slide: SlideSummary, isAnswer: boolean) =>
      deck.postMessage({
        from,
        isAnswer,
        payload: { ...deckState(0), slide },
        type: "slide-state",
      } satisfies PresenterChannelMessage)
    const title = () => container.querySelector("header p")?.textContent

    deck.close()
    deck = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    deck.addEventListener("message", ({ data }) => {
      if (data.type === "request-state") {
        answer("first", slides[1], true)
        answer("second", slides[2], true)
      } else {
        moves.push(data)
      }
    })

    await mountConsole()
    await wait(1200)
    expect(title()).toContain("Slide 2")

    press("ArrowRight")
    await expect
      .poll(() => moves)
      .toEqual([{ to: "first", type: "navigate-next" }])

    answer("second", slides[2], false)
    await expect.poll(title).toContain("Slide 3")
    await wait(1200)
    expect(title()).toContain("Slide 3")
  })

  it("says so when the deck closes, and recovers when it comes back", async () => {
    await mountConsole()
    deck.close()

    await expect
      .poll(() => container.textContent, { timeout: 8000 })
      .toContain("in this browser to connect")
    const next = [...container.querySelectorAll("button")].find(
      (candidate) => candidate.textContent === "Next"
    )
    expect(next?.disabled).toBe(true)

    connectDeck()

    await expect
      .poll(() => container.textContent, { timeout: 3000 })
      .not.toContain("in this browser to connect")
  }, 15_000)
})
