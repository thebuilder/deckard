import type { PreviewColorMode, ThemePreviewSlide } from "./slide-previews"

/*
 * What the hero iris is made of. The page and the script that draws the assets,
 * `pnpm --filter playground docs:previews`, both read this file.
 */

interface IrisTheme {
  mode: PreviewColorMode
  theme: string
}

/* From the pupil out to the rim, so the order sets the iris's colors. The last
 * ones are dark, because a loose white slide disappears on a white page. */
export const irisThemes: IrisTheme[] = [
  { mode: "dark", theme: "nexus" },
  { mode: "light", theme: "atelier" },
  { mode: "dark", theme: "atelier" },
  { mode: "light", theme: "cotton" },
  { mode: "light", theme: "ledger" },
  { mode: "dark", theme: "noir" },
  { mode: "dark", theme: "phosphor" },
  { mode: "light", theme: "quorum" },
  { mode: "light", theme: "blueprint" },
  { mode: "dark", theme: "aurora" },
  { mode: "dark", theme: "blueprint" },
  { mode: "dark", theme: "meridian" },
]

export const irisSlides: ThemePreviewSlide[] = [
  "opening",
  "figures",
  "decision",
  "close",
]

/* The second the still image is drawn at. The animation starts there too, so
 * the canvas takes over from the image without a jump. */
export const irisStillSeconds = 12

export const irisAtlasPath = "/hero/slides.webp"
export const irisStillPath = "/hero/iris.webp"

/* The theme of the slide reflected in the pupil, by its place in the list. */
export const irisReflection = 7
