import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import type { SlideSummary } from "../../deck/types"
import { pushed } from "../__fixtures__/next-navigation"
import { SlideCommandCenter } from "./slide-command-center"

const titles = ["The premise", "Revenue by region", "Hiring", "Themes"]

// Twelve slides, so a search for 12 has a 1 and a 2 to be confused by.
const slides: SlideSummary[] = Array.from({ length: 12 }, (_, index) => {
  const number = index + 1
  const title = titles[index] ?? `Appendix ${number}`

  return {
    href: `/slides/${number}`,
    id: `slug-${number}`,
    number,
    stepCount: 0,
    title,
  }
})

const list = page.getByRole("dialog", { name: "Test deck" })

let container: HTMLDivElement
let root: Root

// The list arrives in a chunk of its own, and its field takes the focus.
async function waitForSearch() {
  await vi.waitUntil(() => document.activeElement?.matches("[role=combobox]"))
}

async function openList() {
  await userEvent.keyboard("{Control>}k{/Control}")
  await waitForSearch()
}

beforeEach(async () => {
  pushed.length = 0
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <SlideCommandCenter
      currentNumber={2}
      deckTitle="Test deck"
      slides={slides}
    />
  )
  await vi.waitUntil(() => container.querySelector("button"))
})

afterEach(() => {
  root.unmount()
  container.remove()
})

describe("SlideCommandCenter", () => {
  it("lists every slide and marks the one on screen", async () => {
    await openList()

    const rows = list
      .getByRole("option")
      .elements()
      .map((row) => row.textContent)

    expect(rows).toHaveLength(slides.length)
    expect(rows.filter((row) => row.endsWith("Current"))).toEqual([
      expect.stringContaining("Revenue by region"),
    ])
  })

  it.each([
    ["a title", "hiring", "/slides/3"],
    ["the start of a word", "theme", "/slides/4"],
    ["two words", "region rev", "/slides/2"],
    ["a number", "12", "/slides/12"],
    ["an id", "slug-7", "/slides/7"],
  ])("goes to the slide %s names", async (_, query, href) => {
    await openList()
    await userEvent.keyboard(`${query}{Enter}`)

    await expect.poll(() => pushed).toEqual([href])
    await expect.element(list).not.toBeInTheDocument()
  })

  it("says so when nothing matches", async () => {
    await openList()
    await userEvent.keyboard("zzzz")

    await expect.element(list.getByText("No slides found.")).toBeVisible()
  })

  it("closes on the keys that opened it", async () => {
    await openList()
    await userEvent.keyboard("{Control>}k{/Control}")

    await expect.element(list).not.toBeInTheDocument()
  })

  it("finds the slide by number ahead of a title that starts with it", async () => {
    await openList()
    await userEvent.keyboard("5{Enter}")

    await expect.poll(() => pushed).toEqual(["/slides/5"])
  })

  it("looks inside words when no word starts with what was typed", async () => {
    await openList()
    await userEvent.keyboard("gion{Enter}")

    await expect.poll(() => pushed).toEqual(["/slides/2"])
  })

  it("closes on one Escape with something typed", async () => {
    await openList()
    await userEvent.keyboard("hir{Escape}")

    await expect.element(list).not.toBeInTheDocument()
  })

  it("keeps the focus in the field when its icon is clicked", async () => {
    await openList()
    await page
      .elementLocator(
        document.querySelector("[data-deck-slide-list-search] svg") as Element
      )
      .click()

    expect(document.activeElement?.matches("[role=combobox]")).toBe(true)
  })

  it("closes on Escape and gives focus back to the button", async () => {
    const button = page.getByRole("button", { name: "Go to slide" })

    await button.click()
    await waitForSearch()
    await userEvent.keyboard("{Escape}")

    await expect.element(list).not.toBeInTheDocument()
    await expect.element(button).toHaveFocus()
  })
})
