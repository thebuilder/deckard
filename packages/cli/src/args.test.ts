import { describe, expect, it } from "vitest"

import { parseArgs } from "./args.ts"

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
})
