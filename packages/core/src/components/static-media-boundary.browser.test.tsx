import { act } from "react"
import type { Root } from "react-dom/client"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StaticMediaBoundary } from "./static-media-boundary"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let container: HTMLDivElement
let root: Root

// A headless browser has no file to play, so the element keeps its own account
// of whether it is playing.
function addVideo({ playing }: { playing: boolean }) {
  const video = document.createElement("video")
  let paused = !playing

  Object.defineProperty(video, "paused", { get: () => paused })
  video.pause = vi.fn(() => {
    paused = true
  })
  video.play = vi.fn(() => {
    paused = false
    return Promise.resolve()
  })
  video.autoplay = true
  container.querySelector("[data-testid='media']")?.append(video)

  return video
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: hidden,
  })
  document.dispatchEvent(new Event("visibilitychange"))
}

function mount(enabled = false) {
  act(() => {
    root.render(
      <StaticMediaBoundary enabled={enabled}>
        <div data-testid="media" />
      </StaticMediaBoundary>
    )
  })
}

beforeEach(() => {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  Reflect.deleteProperty(document, "hidden")
})

describe("StaticMediaBoundary", () => {
  it("pauses a playing video while the tab is hidden and resumes it with its sound", () => {
    mount()
    const video = addVideo({ playing: true })

    setHidden(true)
    expect(video.paused).toBe(true)

    setHidden(false)
    expect(video.paused).toBe(false)
    expect(video.muted).toBe(false)
    expect(video.autoplay).toBe(true)
  })

  it("leaves a video the presenter paused where it was", () => {
    mount()
    const video = addVideo({ playing: false })

    setHidden(true)
    setHidden(false)

    expect(video.play).not.toHaveBeenCalled()
  })

  it("mutes and stops media in a frozen slide", async () => {
    mount(true)
    const video = addVideo({ playing: true })

    await expect.poll(() => video.paused).toBe(true)
    expect(video.muted).toBe(true)
    expect(video.autoplay).toBe(false)
  })
})
