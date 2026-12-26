import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it, it as test } from "vitest"

import {
  assertScreenshotDirectory,
  contactSheetPath,
  readManifest,
  resetScreenshotDirectory,
  screenshotDirectory,
  writeManifest,
} from "./screenshot-store.ts"

const manifest = {
  canvas: { height: 1080, width: 1920 },
  colorMode: "dark",
  slides: [
    {
      file: "intro.png",
      href: "/slides/intro",
      id: "intro",
      number: 1,
      title: "Intro",
    },
  ],
}

let directory: string

beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "deckard-shots-"))
})

afterEach(() => {
  fs.rmSync(directory, { force: true, recursive: true })
})

describe("a directory named with --out", () => {
  it("replaces its own last run and keeps what is next to it", () => {
    writeManifest(directory, manifest)
    fs.writeFileSync(path.join(directory, "intro.png"), "")
    fs.writeFileSync(path.join(directory, "notes.txt"), "")

    resetScreenshotDirectory(directory)

    expect(fs.existsSync(path.join(directory, "intro.png"))).toBe(false)
    expect(fs.existsSync(path.join(directory, "notes.txt"))).toBe(true)
  })

  it("refuses files it did not write, another tool's manifest included", () => {
    fs.writeFileSync(path.join(directory, "photo.png"), "")
    fs.writeFileSync(path.join(directory, "manifest.json"), '{"name":"app"}')

    expect(() => resetScreenshotDirectory(directory)).toThrow("did not write")
    expect(fs.existsSync(path.join(directory, "photo.png"))).toBe(true)
  })

  it("takes a new or an empty one", () => {
    expect(() => assertScreenshotDirectory(directory)).not.toThrow()
    expect(() =>
      assertScreenshotDirectory(path.join(directory, "new"))
    ).not.toThrow()
  })
})

describe("contactSheetPath", () => {
  it("sits beside the set and is named after it", () => {
    expect(path.basename(contactSheetPath(screenshotDirectory))).toBe(
      "contact-sheet.png"
    )
    expect(contactSheetPath(path.join(directory, "before"))).toBe(
      path.join(directory, "before-sheet.png")
    )
  })
})

test("says how to capture when there is no set to read", () => {
  expect(() => readManifest(directory)).toThrow("deck:screenshots")
})
