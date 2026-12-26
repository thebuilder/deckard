import { describe, expect, it } from "vitest"
import { overviewUrl, slideStepUrl } from "./overview-url"

describe("overviewUrl", () => {
  it("names the slide it was opened from", () => {
    expect(overviewUrl("/overview", "intro")).toBe("/overview?slide=intro")
  })

  it("carries the step, so closing it lands where the talk was", () => {
    expect(overviewUrl("/overview", "clipping", 2)).toBe(
      "/overview?slide=clipping&step=2"
    )
  })
})

describe("slideStepUrl", () => {
  it("leaves the first step out", () => {
    expect(slideStepUrl("/slides/intro", 0)).toBe("/slides/intro")
    expect(slideStepUrl("/slides/clipping", 2)).toBe("/slides/clipping?step=2")
  })
})
