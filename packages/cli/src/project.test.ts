import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { deckDirectory, sourceDirectory } from "./project.ts"

let root: string

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "deckard-project-"))
})

afterEach(() => {
  fs.rmSync(root, { force: true, recursive: true })
})

describe("sourceDirectory", () => {
  it("is the root in an app with app/, and in an empty directory", () => {
    expect(sourceDirectory(root)).toBe("")
    fs.mkdirSync(path.join(root, "app"))
    expect(sourceDirectory(root)).toBe("")
  })

  it("is src in an app with src/app, unless app/ is there too", () => {
    fs.mkdirSync(path.join(root, "src/app"), { recursive: true })
    expect(sourceDirectory(root)).toBe("src")
    fs.mkdirSync(path.join(root, "app"))
    expect(sourceDirectory(root)).toBe("")
  })
})

describe("deckDirectory", () => {
  it("is beside app/, unless only the root has a deck/", () => {
    fs.mkdirSync(path.join(root, "src/app"), { recursive: true })
    expect(deckDirectory(root)).toBe("src")
    fs.mkdirSync(path.join(root, "deck"))
    expect(deckDirectory(root)).toBe("")
    fs.mkdirSync(path.join(root, "src/deck"))
    expect(deckDirectory(root)).toBe("src")
  })
})
