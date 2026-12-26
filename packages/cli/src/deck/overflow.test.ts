import { describe, expect, it } from "vitest"

import { overflowLines } from "./overflow.ts"

const finding = {
  description: "slide content runs 40px below the canvas",
  href: "/slides/roadmap",
}

describe("overflowLines", () => {
  it("reports a finding in both modes once, naming them", () => {
    expect(
      overflowLines(
        [
          { ...finding, mode: "light" },
          { ...finding, mode: "dark" },
          { ...finding, href: "/slides/close", mode: "dark" },
        ],
        ["light", "dark"]
      )
    ).toEqual([
      "/slides/roadmap  slide content runs 40px below the canvas  (light and dark)",
      "/slides/close  slide content runs 40px below the canvas  (dark)",
    ])
  })

  it("leaves the mode out when only one was checked", () => {
    expect(overflowLines([{ ...finding, mode: "dark" }], ["dark"])).toEqual([
      "/slides/roadmap  slide content runs 40px below the canvas",
    ])
  })
})
