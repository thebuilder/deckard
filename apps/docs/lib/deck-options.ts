/*
 * What the landing page lets a reader change on a running deck, and the code
 * that sets the same thing in a deck of their own. The values of `art` are
 * core's own list. The deck reads each one from the `deckard:view` message.
 */
import { slideThemeArtLevels } from "@thebuilder/deckard-core"

interface Accent {
  /* Empty for the color the theme ships with. */
  color: string
  label: string
}

export const accents: readonly Accent[] = [
  { color: "", label: "The theme's own" },
  { color: "#0b5fff", label: "Blue" },
  { color: "#0a8f5b", label: "Green" },
  { color: "#e11d48", label: "Red" },
  { color: "#ffc400", label: "Yellow" },
]

/* Where the color input opens. */
export const customAccent = "#ff6a13"

const artLabels = { full: "Full", off: "Off", quiet: "Quiet" }

export const artLevels = slideThemeArtLevels.map((value) => ({
  label: artLabels[value],
  value,
}))

export const chromeSwitches = [
  { label: "Header", name: "header" },
  { label: "Footer", name: "footer" },
  { label: "Progress bar", name: "progress" },
] as const

/*
 * The sample. The script in ThemeOptions.astro rewrites the values it marks by
 * the text they start with, so each one appears once as a value of its own.
 */
export const optionsCode = (theme: string) => `export const deck = defineDeck({
  theme: customizeTheme(${theme}, {
    accent: "${customAccent}",
    art: "full",
  }),
  header: { mode: "auto" /* ... */ },
  footer: { mode: "visible", progress: true },
  slides,
  // ...
})`
