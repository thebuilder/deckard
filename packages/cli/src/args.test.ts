import { describe, expect, it } from "vitest"

import { listFlag, parseArgs } from "./args.ts"

const spec = {
  booleans: ["light"],
  onByDefault: ["install"],
  strings: ["port"],
}

describe("parseArgs", () => {
  it("reads flags, values, and positionals", () => {
    expect(
      parseArgs(["pdf", "--light", "--port", "4000", "--no-install"], spec)
    ).toEqual({
      flags: { install: false, light: true, port: "4000" },
      positionals: ["pdf"],
    })
  })

  it("skips the separator a package manager passes through", () => {
    expect(parseArgs(["--", "--light"], spec)).toEqual({
      flags: { light: true },
      positionals: [],
    })
  })

  it.each(["-x", "-light"])("rejects %s instead of reading a name", (flag) => {
    expect(() => parseArgs([flag], spec)).toThrow(`Unknown flag ${flag}`)
  })

  it("lists each flag in the form that changes something", () => {
    expect(() => parseArgs(["--dark"], spec)).toThrow(
      "This command takes: --light, --no-install, --port."
    )
  })

  it("asks for the value a flag is missing", () => {
    expect(() => parseArgs(["--port", "--light"], spec)).toThrow(
      "--port needs a value"
    )
    expect(() => parseArgs(["--port", "-h"], spec)).toThrow(
      "--port needs a value"
    )
  })

  it("adds up a list flag, repeated or split by commas", () => {
    const args = parseArgs(["--slide", "a, b", "--slide=c"], {
      lists: ["slide"],
    })

    expect(listFlag(args, "slide")).toEqual(["a", "b", "c"])
    expect(listFlag(parseArgs([], spec), "slide")).toBeUndefined()
  })

  it("rejects a list flag that names nothing", () => {
    expect(() =>
      listFlag(parseArgs(["--slide=,"], { lists: ["slide"] }), "slide")
    ).toThrow("--slide needs a value")
  })
})
