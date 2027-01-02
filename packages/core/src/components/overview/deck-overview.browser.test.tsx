import { act } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { DeckPresentation, OverviewSlide } from "../../deck/types"
import type { PresenterChannelMessage } from "../../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../../types/presenter"
import { pushed } from "../__fixtures__/next-navigation"
import { useIsPresenterPreview } from "../slide/slide-context"
import {
  SlideStep,
  SlideStepper,
  useSlideStepper,
} from "../slide/slide-stepper"
import { DeckOverview } from "./deck-overview"

import "../../../styles.css"

const deck: DeckPresentation = {
  canvas: {
    fit: "contain",
    height: 1080,
    margin: 0,
    mode: "fixed",
    width: 1920,
  },
  presenterHref: "/presenter",
  showProgress: true,
  theme: {
    className: "",
    colorModes: ["light", "dark"],
    defaultColorMode: "light",
    id: "test",
  },
  title: "Test deck",
  titleHref: "/",
}

function PreviewProbe() {
  return <i data-preview={String(useIsPresenterPreview())} />
}

function BackButton() {
  const stepper = useSlideStepper()

  return (
    <button
      data-step={stepper?.currentStep}
      onClick={stepper?.previous}
      type="button"
    >
      back
    </button>
  )
}

function overviewSlide(number: number): OverviewSlide {
  return {
    background: "default",
    body: (
      <>
        <a href="/elsewhere">A link on the slide</a>
        <SlideStep step={2}>
          <b data-last-step={number}>last step</b>
        </SlideStep>
        <PreviewProbe />
      </>
    ),
    footer: "visible",
    header: "auto",
    href: `/slides/s${number}`,
    id: `s${number}`,
    layout: "default",
    notes: `Notes ${number}`,
    number,
    stepCount: 3,
    title: `Slide ${number}`,
  }
}

const slides = Array.from({ length: 7 }, (_, index) => overviewSlide(index + 1))

let container: HTMLDivElement
let root: Root

function mount(search = "") {
  window.history.replaceState(null, "", `${window.location.pathname}${search}`)
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  act(() => root.render(<DeckOverview deck={deck} slides={slides} />))
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })

  // Three across, without the Tailwind build an app has.
  const list = container.querySelector("ol")
  list?.style.setProperty("display", "grid")
  list?.style.setProperty("grid-template-columns", "repeat(3, 200px)")
}

function press(key: string) {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key })
  )
}

function focusedSlide() {
  return document.activeElement?.getAttribute("href")
}

beforeEach(() => {
  pushed.length = 0
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  root.unmount()
  container.remove()
})

describe("DeckOverview", () => {
  it("shows every slide with its last step, and none of it takes focus", () => {
    mount()

    expect(container.querySelectorAll("[data-slide-canvas]")).toHaveLength(7)
    expect(
      container
        .querySelector("[data-last-step]")
        ?.closest("[aria-hidden='true']")
        ?.hasAttribute("inert")
    ).toBe(true)
    expect(
      container.querySelector("[data-last-step]")?.parentElement?.inert
    ).toBe(false)
    expect(container.querySelector("[data-preview]")?.outerHTML).toContain(
      'data-preview="true"'
    )
  })

  it("starts on the slide it was opened from", () => {
    mount("?slide=s4")

    expect(focusedSlide()).toBe("/slides/s4")
    expect(document.activeElement?.getAttribute("aria-current")).toBe("true")
  })

  it("marks the slide it was opened from, and no slide with a current item of its own", () => {
    mount("?slide=s4")

    const thumbnails = [
      ...container.querySelectorAll<HTMLElement>("[data-overview-thumbnail]"),
    ]
    const item = document.createElement("i")

    item.setAttribute("aria-current", "step")
    thumbnails.at(-1)?.append(item)

    const ringed = thumbnails.filter(
      (thumbnail) => getComputedStyle(thumbnail).boxShadow !== "none"
    )

    expect(ringed).toHaveLength(1)
    expect(ringed[0]).not.toBe(thumbnails.at(-1))
  })

  it("moves through the grid by column and by row", () => {
    mount("?slide=s2")

    press("ArrowDown")
    expect(focusedSlide()).toBe("/slides/s5")
    press("ArrowRight")
    expect(focusedSlide()).toBe("/slides/s6")
    // Nothing is under the last full row here, so the focus stays.
    press("ArrowDown")
    expect(focusedSlide()).toBe("/slides/s6")
    press("End")
    expect(focusedSlide()).toBe("/slides/s7")
    press("Home")
    expect(focusedSlide()).toBe("/slides/s1")
  })

  it.each(["Escape", "o"])("goes back to the same step on %s", (key) => {
    mount("?slide=s4&step=1")
    press(key)

    expect(pushed).toEqual(["/slides/s4?step=1"])
  })

  it("keeps the presenter window on the slide it was opened from", async () => {
    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    const received: PresenterChannelMessage[] = []
    channel.addEventListener("message", ({ data }) => received.push(data))

    mount("?slide=s4&step=1")

    await vi.waitFor(() => {
      expect(received.at(-1)).toMatchObject({
        payload: { currentStep: 1, notes: "Notes 4", slide: { id: "s4" } },
        type: "slide-state",
      })
    })

    channel.close()
  })

  it.each([
    ["navigate-next", "?slide=s4&step=1", "/slides/s4?step=2"],
    ["navigate-next", "?slide=s4&step=2", "/slides/s5"],
    ["navigate-next", "?slide=s7&step=2", "/slides/s7?step=2"],
    ["navigate-previous", "?slide=s4&step=1", "/slides/s4"],
    ["navigate-previous", "?slide=s4", "/slides/s3?step=2"],
    ["navigate-previous", "?slide=s1", "/slides/s1"],
  ] as const)("answers %s from %s a step at a time", async (type, from, to) => {
    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    mount(from)

    channel.postMessage({ to: "another-tab", type })
    channel.postMessage({ type })

    await vi.waitFor(() => expect(pushed).toEqual([to]))
    channel.close()
  })

  it("stays open while the key that opened it is held down", () => {
    mount("?slide=s4")
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key: "o", repeat: true })
    )

    expect(pushed).toEqual([])
  })

  it("forgets a move to the previous slide that it interrupted", () => {
    function show(href: string, previousHref?: string) {
      Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
      act(() =>
        root.render(
          <SlideStepper
            href={href}
            key={href}
            previousHref={previousHref}
            stepCount={3}
          >
            <BackButton />
          </SlideStepper>
        )
      )
      Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })

      return container.querySelector("button")
    }

    show("/slides/s4", "/slides/s3")?.click()
    mount("?slide=s4")

    expect(show("/slides/s3")?.dataset.step).toBe("0")
  })
})
