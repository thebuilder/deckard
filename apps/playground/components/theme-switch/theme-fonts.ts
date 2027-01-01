import type { SlideTheme } from "@thebuilder/deckard-core"

// Long enough for a slow connection, short enough that a font that never
// arrives does not hold up the theme.
const fontTimeoutMs = 3000

const fontTokens = [
  "--slide-font-heading",
  "--slide-font-body",
  "--slide-font-mono",
  "--slide-font-display",
  "--slide-font-figure",
]

// Browsers write the start of a Latin range as U+0 or U+0000.
const latinRange = /^U\+0+(?:-|$)/iu
const quotes = /["']/gu

const loads = new Map<string, Promise<void>>()

function themeFamilies(theme: SlideTheme): Set<string> {
  const probe = document.createElement("div")

  probe.className = theme.className
  probe.hidden = true
  document.body.append(probe)

  const style = getComputedStyle(probe)
  const families = fontTokens.flatMap((token) =>
    style
      .getPropertyValue(token)
      .split(",")
      .map((family) => family.replace(quotes, "").trim())
  )

  probe.remove()

  return new Set(families)
}

async function loadFaces(theme: SlideTheme) {
  const families = themeFamilies(theme)
  const faces = [...document.fonts].filter(
    (face) =>
      families.has(face.family.replace(quotes, "")) &&
      latinRange.test(face.unicodeRange)
  )

  await Promise.race([
    Promise.allSettled(faces.map((face) => face.load())),
    new Promise((resolve) => {
      setTimeout(resolve, fontTimeoutMs)
    }),
  ])
}

/**
 * Resolves once the theme's Latin fonts are in, so the theme can be shown
 * without its text moving. Every weight is loaded, for the slides that follow.
 */
export function loadThemeFonts(theme: SlideTheme): Promise<void> {
  const load = loads.get(theme.id) ?? loadFaces(theme)

  loads.set(theme.id, load)

  return load
}
