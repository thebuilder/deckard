import { act } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import type { SlideSummary } from "../../deck/types"
import { pushed } from "../__fixtures__/next-navigation"
import { SlideShellRuntime } from "../slide/slide-shell-runtime"
import { SlideViewParamsBoundary } from "../slide/slide-view-params"
import { DeckControls, resetDeckControlsMemory } from "./deck-controls"

import "../../../styles.css"

// The cluster stays up this long after the pointer last moved.
const idleHideMs = 2500
const pastIdle = { interval: 50, timeout: idleHideMs + 1500 }

// Pointer moves and focus land outside any act() scope, the way they do in a
// browser, so the flag is only raised around the renders this test drives itself.
function actNow(work: () => void) {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

  try {
    act(work)
  } finally {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
  }
}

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

let container: HTMLDivElement
let root: Root

function deckControls(presenterHref: string | undefined) {
  return (
    <DeckControls
      currentNumber={2}
      deckTitle="Test deck"
      next={slides[2]}
      overviewHref="/overview"
      presenterHref={presenterHref}
      previous={slides[0]}
      showColorModeToggle={true}
      slides={slides}
    />
  )
}

function mountControls(
  { presenterHref }: { presenterHref?: string } = {
    presenterHref: "/presenter",
  }
) {
  actNow(() => {
    root.render(
      <>
        <SlideViewParamsBoundary />
        {deckControls(presenterHref)}
      </>
    )
  })
}

function nextTooltip() {
  return page.getByRole("tooltip", { name: "Next slide" })
}

// A slide navigation unmounts the cluster and mounts a new one.
function remountControls() {
  actNow(() => root.unmount())
  root = createRoot(container)
  mountControls()
}

// The URL store is module state, so a test that needs a particular URL has the
// boundary publish it before the cluster mounts and reads it.
function readUrl(search: string) {
  window.history.replaceState(null, "", `${window.location.pathname}${search}`)
  actNow(() => root.render(<SlideViewParamsBoundary />))
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function controls() {
  const nav = container.querySelector<HTMLElement>("[data-deck-controls]")

  if (!nav) {
    throw new Error("DeckControls did not render its landmark")
  }

  return nav
}

function cluster() {
  const node = container.querySelector<HTMLElement>(
    "[data-deck-controls-cluster]"
  )

  if (!node) {
    throw new Error("DeckControls did not render its cluster")
  }

  return node
}

// Where the fade ends. A busy machine draws too few frames to wait for it.
function settledOpacity() {
  for (const fade of cluster().getAnimations()) {
    fade.finish()
  }

  return getComputedStyle(cluster()).opacity
}

function isRevealed() {
  return controls().hasAttribute("data-deck-controls-revealed")
}

function button(label: string) {
  const node = container.querySelector<HTMLButtonElement>(
    `[data-deck-controls] button[aria-label="${label}"]`
  )

  if (!node) {
    throw new Error(`DeckControls did not render a ${label} button`)
  }

  return node
}

function presenterWindow(href: string) {
  return { focus: vi.fn(), location: { href } } as unknown as Window
}

function handle() {
  return container.querySelector<HTMLButtonElement>(
    '[data-deck-controls] button[aria-label$="deck controls"]'
  )
}

// A headless browser reports one machine. These tests are about the other kinds,
// so the two queries the cluster asks are answered for them.
function stubMediaQueries(matching: Record<string, boolean>) {
  const original = window.matchMedia

  window.matchMedia = ((query: string) => ({
    addEventListener: () => undefined,
    matches: matching[query] ?? false,
    media: query,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia

  return () => {
    window.matchMedia = original
  }
}

// The viewport corner farthest from the cluster, well past revealDistance.
function moveAwayFromControls() {
  const box = controls().getBoundingClientRect()
  const x = box.left > window.innerWidth - box.right ? 0 : window.innerWidth - 1
  const y =
    box.top > window.innerHeight - box.bottom ? 0 : window.innerHeight - 1

  movePointerTo(x, y)
}

function movePointerTo(x: number, y: number, pointerType = "mouse") {
  window.dispatchEvent(
    new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType })
  )
}

function movePointerOntoControls(pointerType?: string) {
  const box = controls().getBoundingClientRect()

  movePointerTo(box.left + box.width / 2, box.top + box.height / 2, pointerType)
}

beforeEach(() => {
  // A captured page skips the first-mount reveal, so every test starts with the
  // cluster at rest. The intro tests clear the marker.
  resetDeckControlsMemory()
  document.documentElement.setAttribute("data-deck-capture", "")
  pushed.length = 0
  container = document.createElement("div")
  container.style.position = "fixed"
  container.style.inset = "0"
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  actNow(() => root.unmount())
  container.remove()
  document.documentElement.removeAttribute("data-deck-capture")
  window.history.replaceState(null, "", window.location.pathname)
  vi.restoreAllMocks()
})

describe("DeckControls", () => {
  it("labels itself as a landmark and starts hidden at rest", () => {
    mountControls()

    expect(controls().getAttribute("aria-label")).toBe("Deck controls")
    expect(isRevealed()).toBe(false)
    expect(getComputedStyle(cluster()).opacity).toBe("0")
    expect(getComputedStyle(cluster()).pointerEvents).toBe("none")
  })

  it("keeps every control in the accessibility tree while it is hidden", () => {
    mountControls()

    expect(isRevealed()).toBe(false)
    expect(controls().hasAttribute("hidden")).toBe(false)
    expect(controls().getAttribute("aria-hidden")).toBeNull()
    expect(button("Next slide").offsetParent).not.toBeNull()
  })

  it("omits presenter controls when the route has no presenter page", () => {
    mountControls({ presenterHref: undefined })

    expect(
      container.querySelector('[aria-label="Open presenter view"]')
    ).toBeNull()
  })

  it("loads the deck's presenter route into a new window", () => {
    const opened = presenterWindow("about:blank")
    vi.spyOn(window, "open").mockReturnValue(opened)
    mountControls({ presenterHref: "/review/presenter" })

    button("Open presenter view").click()

    expect(opened.location.href).toBe("/review/presenter")
    expect(opened.focus).toHaveBeenCalled()
  })

  it.each(["https://deck.example/not-the-presenter", "chrome-error://page"])(
    "loads the presenter route over a window left on %s",
    (current) => {
      const opened = presenterWindow(current)
      vi.spyOn(window, "open").mockReturnValue(opened)
      mountControls({ presenterHref: "/review/presenter" })

      button("Open presenter view").click()

      expect(opened.location.href).toBe("/review/presenter")
    }
  )

  // Loading the route again restarts the talk timer.
  it("brings an open presenter window forward without loading it again", () => {
    const current = "https://deck.example/review/presenter"
    const opened = presenterWindow(current)
    const open = vi.spyOn(window, "open").mockReturnValue(opened)
    mountControls({ presenterHref: "/review/presenter" })

    button("Open presenter view").click()

    expect(open).toHaveBeenCalledWith(
      "",
      "slideshow-presenter",
      expect.any(String)
    )
    expect(opened.location.href).toBe(current)
    expect(opened.focus).toHaveBeenCalled()
  })

  it("reveals the cluster when a control takes focus", async () => {
    mountControls()

    button("Go to slide").focus()

    await vi.waitUntil(isRevealed)

    expect(settledOpacity()).toBe("1")
    expect(getComputedStyle(cluster()).pointerEvents).toBe("auto")
  })

  it("hides the cluster again when focus leaves it", async () => {
    mountControls()

    button("Next slide").focus()
    await vi.waitUntil(isRevealed)

    button("Next slide").blur()
    await vi.waitUntil(() => !isRevealed())

    expect(settledOpacity()).toBe("0")
  })

  it("reveals the cluster when the pointer moves anywhere and hides it once the pointer rests", async () => {
    const restore = stubMediaQueries({ "(any-pointer: fine)": true })

    try {
      mountControls()

      moveAwayFromControls()
      await vi.waitUntil(isRevealed)

      const movedAt = Date.now()

      await vi.waitUntil(() => !isRevealed(), pastIdle)

      expect(Date.now() - movedAt).toBeGreaterThanOrEqual(idleHideMs - 100)
    } finally {
      restore()
    }
  })

  it("keeps the cluster up while the pointer rests near it, across a slide navigation", async () => {
    const restore = stubMediaQueries({ "(any-pointer: fine)": true })

    try {
      mountControls()

      movePointerOntoControls()
      await vi.waitUntil(isRevealed)
      await wait(idleHideMs + 300)

      expect(isRevealed()).toBe(true)

      remountControls()

      expect(isRevealed()).toBe(true)

      moveAwayFromControls()
      await vi.waitUntil(() => !isRevealed(), pastIdle)
    } finally {
      restore()
    }
  }, 15_000)

  it("keeps a reveal earned by movement across a slide navigation", async () => {
    const restore = stubMediaQueries({ "(any-pointer: fine)": true })

    try {
      mountControls()
      moveAwayFromControls()
      await vi.waitUntil(isRevealed)

      remountControls()

      expect(isRevealed()).toBe(true)
    } finally {
      restore()
    }
  })

  it("reveals the cluster once when the deck first mounts, and not on later mounts", async () => {
    document.documentElement.removeAttribute("data-deck-capture")
    mountControls()

    await vi.waitUntil(isRevealed)
    await vi.waitUntil(() => !isRevealed(), pastIdle)

    remountControls()
    await wait(100)

    expect(isRevealed()).toBe(false)
  }, 10_000)

  it("skips the first-mount reveal while the page is captured", async () => {
    document.documentElement.setAttribute("data-deck-capture", "")
    mountControls()
    await wait(100)

    expect(isRevealed()).toBe(false)
  })

  it("ignores touch movement", async () => {
    const restore = stubMediaQueries({ "(any-pointer: fine)": true })

    try {
      mountControls()
      movePointerOntoControls("touch")
      await wait(100)

      expect(isRevealed()).toBe(false)
    } finally {
      restore()
    }
  })

  it("sits in a shell that drops it from a presenter preview", () => {
    readUrl("?presenterPreview=1")
    actNow(() =>
      root.render(
        <SlideShellRuntime
          controls={deckControls("/presenter")}
          slide={slides[1]}
          slides={slides}
        >
          <div />
        </SlideShellRuntime>
      )
    )

    expect(getComputedStyle(controls()).display).toBe("none")
  })

  it("still answers the command shortcut while it is hidden", async () => {
    mountControls()

    expect(isRevealed()).toBe(false)

    await userEvent.keyboard("{Control>}k{/Control}")

    await vi.waitUntil(isRevealed)
  })

  it("names the slide list and its search field", async () => {
    mountControls()
    button("Go to slide").click()

    await expect
      .element(page.getByRole("dialog", { name: "Test deck" }))
      .toBeInTheDocument()
    await expect
      .element(page.getByRole("combobox", { name: "Go to slide" }))
      .toBeInTheDocument()
  })

  it("adds no heading to the page while the slide list is closed", () => {
    mountControls()

    expect(document.querySelector("h2")).toBeNull()
  })

  it("gives a hybrid machine the handle and the pointer reveal", async () => {
    const restore = stubMediaQueries({
      "(any-pointer: coarse)": true,
      "(any-pointer: fine)": true,
    })

    try {
      mountControls()

      expect(handle()).not.toBeNull()

      movePointerOntoControls()
      await vi.waitUntil(isRevealed)
    } finally {
      restore()
    }
  })

  it("docks the cluster open on a machine whose primary pointer is coarse", () => {
    const restore = stubMediaQueries({
      "(any-pointer: coarse)": true,
      "(pointer: coarse)": true,
    })

    try {
      mountControls()

      expect(handle()).toBeNull()
      expect(isRevealed()).toBe(true)
    } finally {
      restore()
    }
  })

  it("puts a deck's accessory first in the cluster", () => {
    actNow(() => {
      root.render(
        <DeckControls
          accessory={<select aria-label="Deck theme" />}
          currentNumber={2}
          deckTitle="Test deck"
          showColorModeToggle={false}
          slides={slides}
        />
      )
    })

    expect(cluster().firstElementChild?.getAttribute("aria-label")).toBe(
      "Deck theme"
    )
  })

  it("hands keyboard focus on Next to the next slide's controls", async () => {
    mountControls()
    button("Previous slide").focus()
    await userEvent.tab()
    remountControls()

    expect(document.activeElement).toBe(button("Next slide"))
  })

  it("lets go of a button that was clicked", async () => {
    mountControls()
    movePointerOntoControls()
    await vi.waitUntil(isRevealed)
    await userEvent.click(button("Next slide"))
    remountControls()

    expect(document.activeElement).toBe(document.body)
  })

  it.each(["select", "input", "dialog"])(
    "leaves the letters to a %s on the slide",
    async (kind) => {
      const open = vi.spyOn(window, "open").mockReturnValue(null)
      const mode = document.documentElement.className
      mountControls()
      const field = document.createElement(kind === "dialog" ? "div" : kind)
      if (kind === "dialog") {
        field.role = "dialog"
        field.tabIndex = 0
      }
      container.append(field)
      field.focus()
      await userEvent.keyboard(kind === "dialog" ? "o" : "opd")

      expect(pushed).toEqual([])
      expect(open).not.toHaveBeenCalled()
      expect(document.documentElement.className).toBe(mode)
      open.mockRestore()
    }
  )

  it("shows a tooltip with the key that does the same", async () => {
    mountControls()
    movePointerOntoControls()
    await vi.waitUntil(isRevealed)
    await vi.waitUntil(() => button("Show all slides").ariaKeyShortcuts)
    await userEvent.hover(button("Show all slides"))

    await expect
      .element(page.getByRole("tooltip"))
      .toHaveTextContent("Show all slides\u2066O\u2069")
  })

  it("names a button once, with its tooltip closed or open", async () => {
    mountControls()
    await vi.waitUntil(() => button("Next slide").ariaKeyShortcuts)
    const next = page.getByRole("button", { exact: true, name: "Next slide" })

    await expect.element(next).toHaveAccessibleDescription("")
    button("Next slide").focus()
    await expect.element(page.getByRole("tooltip")).toBeInTheDocument()
    await expect.element(next).toHaveAccessibleDescription("")
  })

  it("keeps the tooltip closed on the slide a press moved to", async () => {
    mountControls()
    await vi.waitUntil(() => button("Next slide").ariaKeyShortcuts)
    button("Previous slide").focus()
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    remountControls()
    expect(document.activeElement).toBe(button("Next slide"))
    await wait(700)

    expect(nextTooltip().query()).toBeNull()
    button("Previous slide").focus()
    await wait(50)
    button("Next slide").focus()
    await expect.element(nextTooltip()).toBeInTheDocument()
  })

  it("opens the tooltip again once the pointer comes back", async () => {
    mountControls()
    movePointerOntoControls()
    await vi.waitUntil(isRevealed)
    await vi.waitUntil(() => button("Next slide").ariaKeyShortcuts)
    await userEvent.click(button("Next slide"))
    remountControls()
    await wait(700)

    expect(nextTooltip().query()).toBeNull()
    await userEvent.hover(document.body)
    await userEvent.hover(button("Next slide"))
    await expect.element(nextTooltip()).toBeInTheDocument()
  })

  describe("a button whose tooltip is still loading", () => {
    // A copy of the module that has not loaded the tooltip yet.
    async function mountFreshButton(copy: string) {
      const fresh: typeof import("./control-button") = await import(
        /* @vite-ignore */ `./control-button.tsx?${copy}`
      )

      actNow(() => root.render(<fresh.ControlButton label="Fresh" />))

      const node = container.querySelector("button")
      node?.focus()

      // The button asked first, so it hears first, and React has yet to render.
      await import("./control-tooltip")

      return node
    }

    it("keeps the focus", async () => {
      const node = await mountFreshButton("kept")

      expect(document.activeElement).toBe(node)
      await vi.waitUntil(() => container.querySelector("button") !== node)
      expect(document.activeElement).toBe(container.querySelector("button"))
    })

    it("does not take back a focus that moved on", async () => {
      const node = await mountFreshButton("moved")

      expect(document.activeElement).toBe(node)
      node?.blur()
      await vi.waitUntil(() => container.querySelector("button") !== node)
      expect(document.activeElement).toBe(document.body)
    })
  })

  it("navigates from the revealed buttons", async () => {
    mountControls()

    button("Next slide").focus()
    await vi.waitUntil(isRevealed)

    button("Next slide").click()

    expect(pushed).toEqual(["/slides/3"])
  })
})
