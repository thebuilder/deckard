import { describe, expect, it } from "vitest"

import {
  hasUnlayeredReset,
  isSupportedNode,
  meetsMinimum,
  routeAdapters,
} from "./doctor.ts"

describe("meetsMinimum", () => {
  it("compares the whole version, not the major", () => {
    expect(meetsMinimum("20.9.0", "20.9.0")).toBe(true)
    expect(meetsMinimum("20.8.1", "20.9.0")).toBe(false)
    expect(meetsMinimum("20.19.4", "20.9.0")).toBe(true)
    expect(meetsMinimum("24.14.0", "20.9.0")).toBe(true)
    expect(meetsMinimum("18.20.4", "20.9.0")).toBe(false)
  })
})

describe("isSupportedNode", () => {
  it.each([
    ["18.20.4", false],
    ["20.18.3", false],
    ["20.19.0", true],
    ["21.7.3", false],
    ["22.11.0", false],
    ["22.12.0", true],
    ["24.0.0", true],
  ])("answers for node %s", (version, expected) => {
    expect(isSupportedNode(version)).toBe(expected)
  })
})

describe("hasUnlayeredReset", () => {
  const reset = "* { box-sizing: border-box; margin: 0; padding: 0; }"

  it.each([
    [reset, true],
    ["*, *::before, *::after { padding: 0 }", true],
    [`@layer base { ${reset} }`, false],
    [`@layer a { b { c: d } } @layer base { ${reset} } ${reset}`, true],
    [`/* ${reset} */ * { box-sizing: border-box }`, false],
    [".page * { margin: 0 }", false],
  ])("answers for %s", (css, expected) => {
    expect(hasUnlayeredReset(css)).toBe(expected)
  })
})

describe("routeAdapters", () => {
  function files(
    presenter: false | string,
    slides: string,
    overview: false | string = false
  ) {
    return routeAdapters({ overview, presenter, slides }).map(
      (route) => route.file
    )
  }

  it("asks for the four files a scaffolded deck has", () => {
    expect(files("/presenter", "/slides")).toEqual([
      "app/slides/[id]/page.tsx",
      "app/presenter/page.tsx",
      "app/sitemap.ts",
      "app/page.tsx",
    ])
  })

  it("follows the routes the deck configures", () => {
    expect(files("/talk/notes", "/talk")).toEqual([
      "app/talk/[id]/page.tsx",
      "app/talk/notes/page.tsx",
      "app/sitemap.ts",
    ])
  })

  it("asks for the overview page when the deck names one", () => {
    expect(files(false, "/slides", "/overview")).toContain(
      "app/overview/page.tsx"
    )
  })

  it("asks for no presenter page when the deck turns it off", () => {
    expect(files(false, "/slides")).not.toContain("app/presenter/page.tsx")
  })
})
