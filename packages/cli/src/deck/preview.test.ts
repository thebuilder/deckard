import { spawn, spawnSync } from "node:child_process"
import { EventEmitter } from "node:events"
import process from "node:process"

import type { Page } from "playwright"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { resolveFromProject } from "../project.ts"
import { loadDeck } from "./deck-module.ts"
import {
  openSlide,
  previewProfile,
  selectSlides,
  withCanvasSession,
} from "./preview.ts"

vi.mock("node:child_process", () => ({
  spawn: vi.fn(),
  spawnSync: vi.fn(),
}))

vi.mock("../project.ts", () => ({
  projectRoot: "C:\\My decks\\demo",
  resolveFromProject: vi.fn(),
}))

vi.mock("./deck-module.ts", () => ({ loadDeck: vi.fn() }))

const entry = "C:\\My decks\\demo\\node_modules\\next\\dist\\bin\\next"
const options = {
  port: 4567,
  profile: previewProfile,
  skipBuild: false,
}

const deck = {
  slides: [
    { href: "/slides/intro", id: "intro" },
    { href: "/slides/2", id: "2" },
    { href: "/slides/close", id: "close" },
  ],
  theme: { colorModes: ["light", "dark"] },
} as unknown as Awaited<ReturnType<typeof loadDeck>>

beforeEach(() => {
  vi.mocked(loadDeck).mockResolvedValue(deck)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe("openSlide", () => {
  it("fails on a slide the build does not have", async () => {
    const page = {
      goto: () => Promise.resolve({ ok: () => false, status: () => 404 }),
    } as unknown as Page

    await expect(
      openSlide(page, "http://localhost:3412", "/slides/new", "dark")
    ).rejects.toThrow("/slides/new answered 404")
  })
})

describe("selectSlides", () => {
  const slides = ["intro", "figures", "3"].map((id, index) => ({
    href: `/slides/${id}`,
    id,
    number: index + 1,
  }))

  it("keeps deck order and each slide's place in the deck", () => {
    expect(selectSlides(slides, ["3", "intro"])).toEqual([slides[0], slides[2]])
  })

  it("names the ids the deck has when one is unknown", () => {
    expect(() => selectSlides(slides, ["intro", "figure"])).toThrow(
      'No slide "figure" in this deck. It has: intro, figures, 3.'
    )
  })
})

describe("Next process launch", () => {
  it("builds with Node and the deck's resolved Next entry point", async () => {
    vi.mocked(resolveFromProject).mockReturnValue(entry)
    vi.mocked(spawnSync).mockReturnValue({ status: 1 } as ReturnType<
      typeof spawnSync
    >)

    await expect(withCanvasSession(options, vi.fn())).rejects.toThrow(
      "next build failed"
    )

    expect(resolveFromProject).toHaveBeenCalledWith("next/dist/bin/next")
    expect(spawnSync).toHaveBeenCalledWith(process.execPath, [entry, "build"], {
      cwd: "C:\\My decks\\demo",
      env: process.env,
      stdio: "inherit",
    })
  })

  it("fails on an unknown slide before it builds", async () => {
    await expect(
      withCanvasSession({ ...options, only: ["nope"] }, vi.fn())
    ).rejects.toThrow('No slide "nope"')

    expect(spawnSync).not.toHaveBeenCalled()
  })

  it("starts the preview through Node when reusing a build", async () => {
    vi.mocked(resolveFromProject).mockReturnValue(entry)
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Not serving")))
    vi.spyOn(process, "once").mockReturnValue(process)
    const child = Object.assign(new EventEmitter(), { kill: vi.fn() })
    vi.mocked(spawn).mockImplementation(() => {
      queueMicrotask(() => child.emit("exit", 1))
      return child as unknown as ReturnType<typeof spawn>
    })

    await expect(
      withCanvasSession({ ...options, skipBuild: true }, vi.fn())
    ).rejects.toThrow("preview server exited")

    expect(spawnSync).not.toHaveBeenCalled()
    expect(spawn).toHaveBeenCalledWith(
      process.execPath,
      [entry, "start", "-p", "4567"],
      {
        cwd: "C:\\My decks\\demo",
        env: { ...process.env, NODE_ENV: "production" },
        stdio: "inherit",
      }
    )
  })

  it("explains missing Next dependencies before spawning a build", async () => {
    vi.mocked(resolveFromProject).mockReturnValue(null)

    await expect(withCanvasSession(options, vi.fn())).rejects.toThrow(
      "Next.js does not resolve from this deck"
    )
    expect(spawnSync).not.toHaveBeenCalled()
  })
})
