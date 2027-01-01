import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { resolveCanvas } from "../deck/canvas"
import { resolveTheme } from "../deck/theme"
import { SlideCanvas } from "./slide-canvas"

import "../../styles.css"
import "./__fixtures__/canvas-layout.css"

let container: HTMLDivElement
let root: Root
let sheet: HTMLStyleElement

const ring = () => container.querySelector("[data-slide-overflow]")

beforeEach(() => {
  vi.spyOn(console, "warn").mockReturnValue()
  // Outside the canvas, as a font is: a change here moves no DOM the guard watches.
  sheet = document.createElement("style")
  document.head.append(sheet)
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  root.unmount()
  container.remove()
  sheet.remove()
  vi.restoreAllMocks()
})

describe("SlideOverflowGuard", () => {
  it("measures again when a font arrives", async () => {
    sheet.textContent = "[data-late-type] { height: 3000px }"
    root.render(
      <SlideCanvas
        background="none"
        canvas={resolveCanvas()}
        layout="default"
        theme={resolveTheme()}
      >
        <div data-slide-list="">
          <div data-late-type="" data-slide-list-item="">
            Content
          </div>
        </div>
      </SlideCanvas>
    )
    await vi.waitFor(() => expect(ring()).not.toBeNull())

    sheet.textContent = "[data-late-type] { height: 100px }"
    document.fonts.dispatchEvent(new Event("loadingdone"))
    await vi.waitFor(() => expect(ring()).toBeNull())
  })
})
