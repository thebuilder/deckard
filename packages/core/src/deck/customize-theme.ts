import type {
  SlideColorMode,
  SlideTheme,
  SlideThemeAccent,
  SlideThemeArt,
} from "./types"

export const slideThemeArtLevels = ["full", "quiet", "off"] as const

export interface ThemeCustomization {
  /** One color, as hex. The theme shows a light and a dark version of it that read on its own background. */
  accent?: string
  /** How much of the theme's artwork a slide shows. */
  art?: SlideThemeArt
}

type Rgb = [red: number, green: number, blue: number]

interface Oklch {
  chroma: number
  hue: number
  lightness: number
}

const hexPattern = /^#(?:[\da-f]{3}|[\da-f]{6})$/iu
const readableRatio = 4.5
// What an area of the accent needs to stand out from the background.
const visibleRatio: Record<SlideColorMode, number> = { dark: 3, light: 1.25 }
const lightnessStep = 0.005
const darkInk = "#0b0d10"
const lightInk = "#ffffff"
const blackInk = "#000000"
const defaultSheets: Record<SlideColorMode, string> = {
  dark: "#111111",
  light: "#ffffff",
}

function toLinear(channel: number) {
  return channel <= 0.040_45
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4
}

function toGamma(channel: number) {
  return channel <= 0.003_130_8
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055
}

/** Linear light channels, 0 to 1. */
function parseHex(hex: string): Rgb {
  const digits = hex.slice(1)
  const long =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit).join("")
      : digits

  return [0, 2, 4].map((start) =>
    toLinear(Number.parseInt(long.slice(start, start + 2), 16) / 255)
  ) as Rgb
}

function toHex(color: Rgb) {
  return `#${color
    .map((channel) =>
      Math.round(toGamma(Math.min(1, Math.max(0, channel))) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`
}

function toOklch([red, green, blue]: Rgb): Oklch {
  const l = Math.cbrt(
    0.412_221_470_8 * red + 0.536_332_536_3 * green + 0.051_445_994_9 * blue
  )
  const m = Math.cbrt(
    0.211_903_498_2 * red + 0.680_699_545_1 * green + 0.107_396_956_6 * blue
  )
  const s = Math.cbrt(
    0.088_302_461_9 * red + 0.281_718_837_6 * green + 0.629_978_700_5 * blue
  )
  const a = 1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s
  const b = 0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s

  return {
    chroma: Math.hypot(a, b),
    hue: Math.atan2(b, a),
    lightness: 0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s,
  }
}

function fromOklch({ chroma, hue, lightness }: Oklch): Rgb {
  const a = chroma * Math.cos(hue)
  const b = chroma * Math.sin(hue)
  const l = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3
  const m = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3
  const s = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3

  return [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ]
}

function isInGamut(color: Rgb) {
  return color.every((channel) => channel >= -0.0005 && channel <= 1.0005)
}

/** The color as sRGB, with its chroma lowered until it fits. */
function fitGamut(color: Oklch): Rgb {
  let { chroma } = color

  while (chroma > 0 && !isInGamut(fromOklch({ ...color, chroma }))) {
    chroma = Math.max(0, chroma - 0.004)
  }

  return fromOklch({ ...color, chroma })
}

function luminance([red, green, blue]: Rgb) {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(first: string, second: string) {
  const values = [first, second].map((color) => luminance(parseHex(color)))

  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)
}

/** The accent itself where it has `ratio` against `sheet`, or the closest lightness of it that does. */
function contrastOn(accent: string, sheet: string, ratio: number) {
  if (contrast(accent, sheet) >= ratio) {
    return toHex(parseHex(accent))
  }

  const color = toOklch(parseHex(accent))
  const step =
    contrast(lightInk, sheet) > contrast(darkInk, sheet)
      ? lightnessStep
      : -lightnessStep
  const steps = Math.ceil(1 / lightnessStep)
  let hex = toHex(fitGamut(color))

  for (
    let count = 1;
    count <= steps && contrast(hex, sheet) < ratio;
    count += 1
  ) {
    const lightness = Math.min(1, Math.max(0, color.lightness + step * count))

    hex = toHex(fitGamut({ ...color, lightness }))
  }

  return hex
}

/** White or near-black, whichever reads better. Black covers the mid tones where neither does. */
function inkOn(color: string) {
  const ink =
    contrast(lightInk, color) >= contrast(darkInk, color) ? lightInk : darkInk

  return contrast(ink, color) >= readableRatio ? ink : blackInk
}

function resolveAccent(theme: SlideTheme, accent: string): SlideThemeAccent {
  const forMode = (mode: SlideColorMode) => {
    const background = theme.card?.colors[mode].background ?? ""
    const sheet = hexPattern.test(background) ? background : defaultSheets[mode]
    const color = contrastOn(accent, sheet, readableRatio)
    const fill = contrastOn(accent, sheet, visibleRatio[mode])

    return { color, fill, fillInk: inkOn(fill), ink: inkOn(color) }
  }

  return { dark: forMode("dark"), light: forMode("light") }
}

/**
 * A theme with the deck's own accent color and amount of artwork. Returns a new
 * theme, so the one passed in is unchanged.
 */
export function customizeTheme(
  theme: SlideTheme,
  { accent, art }: ThemeCustomization
): SlideTheme {
  const customized: SlideTheme = { ...theme }

  if (art !== undefined) {
    if (!slideThemeArtLevels.includes(art)) {
      throw new Error(
        `Slide theme "${theme.id}" is customized with art "${art}". Use one of ${slideThemeArtLevels.join(", ")}.`
      )
    }

    customized.art = art
  }

  if (accent !== undefined) {
    if (!hexPattern.test(accent)) {
      throw new Error(
        `Slide theme "${theme.id}" is customized with the accent "${accent}". Write it as hex, such as "#0b5fff".`
      )
    }

    customized.accent = resolveAccent(theme, accent)

    if (theme.card) {
      const { dark, light } = theme.card.colors

      customized.card = {
        ...theme.card,
        colors: {
          dark: { ...dark, accent: customized.accent.dark.color },
          light: { ...light, accent: customized.accent.light.color },
        },
      }
    }
  }

  return customized
}

/**
 * The tokens a customized accent sets on the canvas. `light-dark()` follows the
 * color-scheme the theme declares for each mode.
 */
export function accentTokens({ accent }: SlideTheme): Record<string, string> {
  if (!accent) {
    return {}
  }

  const { dark, light } = accent
  const color = `light-dark(${light.color}, ${dark.color})`

  return {
    "--primary": color,
    "--primary-foreground": `light-dark(${light.ink}, ${dark.ink})`,
    "--ring": color,
    "--slide-accent-fill": `light-dark(${light.fill}, ${dark.fill})`,
    "--slide-accent-ink": `light-dark(${light.fillInk}, ${dark.fillInk})`,
  }
}
