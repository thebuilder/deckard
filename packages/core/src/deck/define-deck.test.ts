import { describe, expect, it } from "vitest"

import { defineDeck } from "./define-deck"
import type { DeckConfig, SlideTheme } from "./types"

const theme: SlideTheme = {
  className: "test-theme",
  colorModes: ["light", "dark"],
  defaultColorMode: "system",
  id: "test",
}

function config(overrides: Partial<DeckConfig> = {}): DeckConfig {
  return {
    description: "Test deck",
    footer: { mode: "visible" },
    header: { brand: "Test", href: "/", mode: "auto" },
    slides: [{ body: null, title: "One" }],
    title: "Test",
    ...overrides,
  }
}

const transitionError = /transition "Slide Left"/u
const systemError = /defaults to "system"/u

describe("defineDeck", () => {
  it("falls back to the app tokens when a deck declares no theme", () => {
    expect(defineDeck(config()).theme.id).toBe("base")
  })

  it("stores the resolved theme on the deck", () => {
    expect(defineDeck(config({ theme })).theme).toEqual(theme)
  })

  it("fails on a theme whose default color mode it cannot support", () => {
    expect(() =>
      defineDeck(config({ theme: { ...theme, colorModes: ["light"] } }))
    ).toThrow(systemError)
  })

  it("leaves every slide's motion on auto by default", () => {
    expect(defineDeck(config()).slides[0].motion).toBe("auto")
  })

  it("freezes every slide when the deck asks for a still deck", () => {
    const frozen = defineDeck(
      config({
        motion: "frozen",
        slides: [{ body: null }, { body: null, motion: "auto" }],
      })
    )

    expect(frozen.slides[0].motion).toBe("frozen")
    expect(frozen.slides[1].motion).toBe("auto")
  })

  it("cuts between slides until a deck names a transition", () => {
    expect(defineDeck(config()).slides[0].transition).toBe("none")
  })

  it("gives every slide the deck's transition unless it sets its own", () => {
    const { slides } = defineDeck(
      config({
        slides: [{ body: null }, { body: null, transition: "wipe" }],
        transition: "fade",
      })
    )

    expect(slides.map((slide) => slide.transition)).toEqual(["fade", "wipe"])
  })

  it("fails on a transition name CSS cannot select", () => {
    expect(() => defineDeck(config({ transition: "Slide Left" }))).toThrow(
      transitionError
    )
  })

  it("carries the optional header meta onto the deck", () => {
    const described = defineDeck(
      config({
        header: { brand: "Test", href: "/", meta: "March 2026", mode: "auto" },
      })
    )

    expect(described.header.meta).toBe("March 2026")
    expect(defineDeck(config()).header.meta).toBeUndefined()
  })

  it("resolves custom routes once", () => {
    const deck = defineDeck(
      config({
        routes: {
          overview: "/review/overview/",
          presenter: "/review/presenter/",
          slides: "/review/",
        },
      })
    )

    expect(deck.routes).toEqual({
      overview: "/review/overview",
      presenter: "/review/presenter",
      slides: "/review",
    })
    expect(deck.slides[0].href).toBe("/review/1")
  })

  it("has no overview until the deck names its route", () => {
    expect(defineDeck(config()).routes.overview).toBe(false)
  })

  it("can disable presenter routes", () => {
    expect(defineDeck(config({ routes: { presenter: false } })).routes).toEqual(
      {
        overview: false,
        presenter: false,
        slides: "/slides",
      }
    )
  })
})
