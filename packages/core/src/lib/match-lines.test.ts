import { describe, expect, it } from "vitest"
import { matchLines } from "./match-lines"

describe("matchLines", () => {
  it("finds the lines that stay around the ones that were added", () => {
    expect(matchLines(["a", "b", "c"], ["a", "new", "b", "c"])).toEqual([
      0, -1, 1, 2,
    ])
  })

  it("keeps each bracket with the block it closes", () => {
    const before = ["one() {", "}", "two() {", "}"]
    const after = ["zero() {", "}", "one() {", "}", "two() {", "}"]

    expect(matchLines(before, after)).toEqual([-1, -1, 0, 1, 2, 3])
  })

  it("follows a line that moved past the others", () => {
    expect(matchLines(["a", "b", "c"], ["c", "a", "b"])).toEqual([2, 0, 1])
  })

  it("does not guess between repeats that moved", () => {
    expect(matchLines(["x", "x", "a", "b"], ["a", "b", "x"])).toEqual([
      2, 3, -1,
    ])
  })

  it("never gives one line to two", () => {
    const matches = matchLines(["a", "}", "b", "}"], ["}", "b", "a", "}", "}"])
    const used = matches.filter((match) => match !== -1)

    expect(new Set(used).size).toBe(used.length)
  })
})
