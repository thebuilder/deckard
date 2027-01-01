import type { PreviewColorMode, ThemePreviewSlide } from "./slide-previews.ts"
import { themePreviewPath } from "./slide-previews.ts"

/*
 * What the hero city shows before and while it runs. The page, the scene, and
 * the script that draws the stills, compose-hero-city.ts in the playground,
 * read this file.
 */

type CitySlide = [
  theme: string,
  slide: ThemePreviewSlide,
  mode: PreviewColorMode,
]

/*
 * The deck the city plays. The hero screen shows one slide after the other, and
 * the first one opens the page. Every other board shows a slide the hero showed
 * earlier, so each change hands a slide on to the next board.
 *
 * Two rules for the order: any four slides in a row are four different slides
 * of the example deck, which keeps the same sentence from standing on two
 * boards, and neighbors do not share a main color. By day the hero screen needs
 * deep slides, because daylight leaves pale ones flat.
 */
const slideOrder: Record<PreviewColorMode, CitySlide[]> = {
  dark: [
    ["atelier", "close", "dark"],
    ["blueprint", "opening", "dark"],
    ["noir", "decision", "dark"],
    ["phosphor", "figures", "dark"],
    ["ledger", "close", "dark"],
    ["aurora", "opening", "dark"],
    ["cotton", "decision", "dark"],
    ["quorum", "figures", "light"],
    ["nexus", "close", "dark"],
    ["ledger", "opening", "dark"],
    ["aurora", "decision", "dark"],
    ["cotton", "figures", "light"],
  ],
  light: [
    ["nexus", "close", "light"],
    ["blueprint", "opening", "dark"],
    ["cotton", "decision", "light"],
    ["quorum", "figures", "dark"],
    ["ledger", "close", "light"],
    ["aurora", "opening", "dark"],
    ["noir", "decision", "dark"],
    ["atelier", "figures", "light"],
    ["quorum", "close", "light"],
    ["cotton", "opening", "dark"],
    ["blueprint", "decision", "dark"],
    ["phosphor", "figures", "dark"],
  ],
}

export function citySlides(mode: PreviewColorMode): string[] {
  return slideOrder[mode].map((slide) => themePreviewPath(...slide))
}

/* A hero as the page lays it out. copy is the box around its text, measured in
 * CSS pixels from the top left corner of the hero. */
interface CityStill {
  copy: { bottom: number; right: number; top: number }
  height: number
  width: number
}

/* The first frame of the scene, drawn ahead for several shapes of the hero.
 * The name of a shape is its width for a height of 100. The boxes are measured
 * on the page, so they change with styles/hero.css and the copy. */
export const cityStills = {
  51: {
    copy: { bottom: 455, right: 372, top: 88 },
    height: 768,
    width: 392,
  },
  56: {
    copy: { bottom: 430, right: 410, top: 88 },
    height: 768,
    width: 430,
  },
  65: {
    copy: { bottom: 430, right: 480, top: 88 },
    height: 768,
    width: 500,
  },
  80: {
    copy: { bottom: 430, right: 543, top: 88 },
    height: 960,
    width: 768,
  },
  133: {
    copy: { bottom: 763, right: 467, top: 280 },
    height: 812,
    width: 1080,
  },
  160: {
    copy: { bottom: 752, right: 525, top: 263 },
    height: 800,
    width: 1280,
  },
  180: {
    copy: { bottom: 752, right: 570, top: 266 },
    height: 800,
    width: 1440,
  },
  205: {
    copy: { bottom: 752, right: 576, top: 266 },
    height: 800,
    width: 1640,
  },
  235: {
    copy: { bottom: 768, right: 576, top: 282 },
    height: 817,
    width: 1920,
  },
} satisfies Record<number, CityStill>

export type CityStillShape = keyof typeof cityStills

/* From the narrowest to the widest. */
export const cityStillShapes: CityStillShape[] = [
  51, 56, 65, 80, 133, 160, 180, 205, 235,
]

export function cityStillPath(mode: PreviewColorMode, shape: CityStillShape) {
  return `/hero/city-${mode}-${shape}.avif`
}

/* The layout behind the address of a still. */
export function cityStillAt(address: string): CityStill | undefined {
  return Object.entries(cityStills).find(([shape]) =>
    address.endsWith(`-${shape}.avif`)
  )?.[1]
}
