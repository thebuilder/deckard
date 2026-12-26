import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { assertEmptyTarget } from "./init.ts"

let target: string

beforeEach(() => {
  target = fs.mkdtempSync(path.join(os.tmpdir(), "deckard-init-"))
})

afterEach(() => {
  fs.rmSync(target, { force: true, recursive: true })
})

describe("assertEmptyTarget", () => {
  it("accepts a directory that is missing, empty, or a new repository", () => {
    expect(() => assertEmptyTarget(path.join(target, "talk"))).not.toThrow()
    expect(() => assertEmptyTarget(target)).not.toThrow()

    fs.mkdirSync(path.join(target, ".git"))
    expect(() => assertEmptyTarget(target)).not.toThrow()
  })

  it("refuses a directory with files in it", () => {
    fs.mkdirSync(path.join(target, ".git"))
    fs.writeFileSync(path.join(target, "notes.md"), "")

    expect(() => assertEmptyTarget(target)).toThrow("already has 1 file in it")
  })
})
