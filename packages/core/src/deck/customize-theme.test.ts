import { describe, expect, it } from "vitest"

import { accentTokens, customizeTheme } from "./customize-theme"
import { resolveBackground, resolveTheme } from "./theme"
import type { SlideTheme, SlideThemeArt } from "./types"

const theme: SlideTheme = {
  card: {
    colors: {
      dark: {
        accent: "#ff8a5c",
        background: "#15110d",
        foreground: "#f5f0e8",
        muted: "#b5aca0",
      },
      light: {
        accent: "#d01818",
        background: "#faf6ee",
        foreground: "#15110d",
        muted: "#5f574c",
      },
    },
    font: { family: "Archivo", weight: 800 },
  },
  className: "test-theme",
  colorModes: ["light", "dark"],
  defaultColorMode: "light",
  id: "test",
  motion: { hero: "aurora" },
}

const artError = /art "loud". Use one of full, quiet, off/u
const tokenPair = /^light-dark\(#0b5fff, #[\da-f]{6}\)$/u
const accentError = /accent "blue". Write it as hex/u

function luminance(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255

    return channel <= 0.040_45
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(first: string, second: string) {
  const [low, high] = [luminance(first), luminance(second)].sort(
    (left, right) => left - right
  )

  return (high + 0.05) / (low + 0.05)
}

describe("customizeTheme", () => {
  it("keeps an accent that already reads", () => {
    const { accent } = customizeTheme(theme, { accent: "#0B5FFF" })

    expect(accent?.light).toEqual({
      color: "#0b5fff",
      fill: "#0b5fff",
      fillInk: "#ffffff",
      ink: "#ffffff",
    })
  })

  it.each([
    "#ffd400",
    "#000000",
    "#ffffff",
    "#0b5fff",
    "#7a1f2b",
    "#00c853",
    "#abc",
    "#7f7f7f",
  ])("gives %s a version that reads in both modes", (color) => {
    const { accent, card } = customizeTheme(theme, { accent: color })

    for (const mode of ["light", "dark"] as const) {
      const resolved = accent?.[mode]
      const sheet = card?.colors[mode].background ?? ""

      if (!resolved) {
        throw new Error("The accent should resolve")
      }

      expect(contrast(resolved.color, sheet)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(resolved.ink, resolved.color)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(resolved.fillInk, resolved.fill)).toBeGreaterThanOrEqual(
        4.5
      )
      expect(contrast(resolved.fill, sheet)).toBeGreaterThanOrEqual(1.25)
    }
  })

  it("keeps a pale accent as it is on an area, and darkens it as text", () => {
    const { accent } = customizeTheme(theme, { accent: "#ffd400" })

    expect(accent?.light.fill).toBe("#ffd400")
    expect(accent?.light.fillInk).toBe("#0b0d10")
    expect(accent?.light.color).not.toBe("#ffd400")
  })

  it("puts the accent on the share card and leaves the theme it was given alone", () => {
    const customized = customizeTheme(theme, { accent: "#0b5fff" })

    expect(customized.card?.colors.light.accent).toBe("#0b5fff")
    expect(theme.card?.colors.light.accent).toBe("#d01818")
    expect(theme.accent).toBeUndefined()
    expect(() => resolveTheme(customized)).not.toThrow()
  })

  it("sets tokens only when the deck picked an accent", () => {
    expect(accentTokens(theme)).toEqual({})
    expect(
      accentTokens(customizeTheme(theme, { accent: "#0b5fff" }))["--primary"]
    ).toMatch(tokenPair)
  })

  it("holds the motion field back when the artwork is off", () => {
    expect(resolveBackground(theme, "hero").field).toBe("aurora")
    expect(
      resolveBackground(customizeTheme(theme, { art: "quiet" }), "hero").field
    ).toBe("aurora")
    expect(
      resolveBackground(customizeTheme(theme, { art: "off" }), "hero")
    ).toEqual({ role: "hero", variant: "default" })
  })

  it("fails on a value it cannot use", () => {
    expect(() =>
      customizeTheme(theme, { art: "loud" as SlideThemeArt })
    ).toThrow(artError)
    expect(() => customizeTheme(theme, { accent: "blue" })).toThrow(accentError)
  })
})
