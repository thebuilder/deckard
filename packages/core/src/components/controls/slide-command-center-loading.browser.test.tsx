import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { page, userEvent } from "vitest/browser"

import type { SlideSummary } from "../../deck/types"
import { SlideCommandCenter } from "./slide-command-center"

const loads: PromiseWithResolvers<never>[] = []

// A chunk that is still on its way, until the test says it failed.
vi.mock("./slide-list-dialog", () => {
  const load = Promise.withResolvers<never>()
  loads.push(load)

  return load.promise
})

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined }),
}))

const slides: SlideSummary[] = []

const button = page.getByRole("button", { name: "Go to slide" })

let container: HTMLDivElement
let root: Root
const reachedDeck: string[] = []
const states: boolean[] = []

function onKeyDown(event: KeyboardEvent) {
  reachedDeck.push(event.key)
}

beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <SlideCommandCenter
      currentNumber={1}
      deckTitle="Test deck"
      onOpenChange={(isOpen) => states.push(isOpen)}
      slides={slides}
    />
  )
  window.addEventListener("keydown", onKeyDown)
})

afterEach(() => {
  window.removeEventListener("keydown", onKeyDown)
  root.unmount()
  container.remove()
})

describe("SlideCommandCenter before its list has loaded", () => {
  it("keeps typed letters from the deck, and closes when the load fails", async () => {
    await button.click()
    await expect.poll(() => states.at(-1)).toBe(true)
    await userEvent.keyboard("do")

    expect(reachedDeck).toEqual([])

    loads[0]?.reject(new Error("offline"))

    await expect.poll(() => states.at(-1)).toBe(false)
  })
})
