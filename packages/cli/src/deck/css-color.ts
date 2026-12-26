import { splitTopLevel } from "./css-rules.ts"

/** Linear light sRGB, 0 to 1, with alpha. */
export interface LinearColor {
  alpha: number
  blue: number
  green: number
  red: number
}

const hexPattern = /^#([\da-f]{3,8})$/iu
const functionPattern = /^([a-z-]+)\((.*)\)$/isu
const mixPercent = /\s+([\d.]+)%$/u
const separators = /[\s,/]+/u
const keywords: Record<string, LinearColor> = {
  black: { alpha: 1, blue: 0, green: 0, red: 0 },
  transparent: { alpha: 0, blue: 0, green: 0, red: 0 },
  white: { alpha: 1, blue: 1, green: 1, red: 1 },
}

type Oklab = [lightness: number, a: number, b: number]

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function toLinear(channel: number): number {
  return channel <= 0.040_45
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4
}

function toGamma(channel: number): number {
  return channel <= 0.003_130_8
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055
}

function fromOklab([lightness, a, b]: Oklab, alpha: number): LinearColor {
  const l = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3
  const m = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3
  const s = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3

  return {
    alpha,
    blue: clamp(-0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s),
    green: clamp(
      -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s
    ),
    red: clamp(4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s),
  }
}

function toOklab({ blue, green, red }: LinearColor): Oklab {
  const l = Math.cbrt(
    0.412_221_470_8 * red + 0.536_332_536_3 * green + 0.051_445_994_9 * blue
  )
  const m = Math.cbrt(
    0.211_903_498_2 * red + 0.680_699_545_1 * green + 0.107_396_956_6 * blue
  )
  const s = Math.cbrt(
    0.088_302_461_9 * red + 0.281_718_837_6 * green + 0.629_978_700_5 * blue
  )

  return [
    0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s,
    1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s,
    0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s,
  ]
}

function parseHex(digits: string): LinearColor | null {
  const long =
    digits.length < 6
      ? [...digits].map((digit) => digit + digit).join("")
      : digits
  const [red, green, blue, alpha = 255] = (long.match(/../gu) ?? []).map(
    (byte) => Number.parseInt(byte, 16)
  )

  return blue === undefined
    ? null
    : {
        alpha: alpha / 255,
        blue: toLinear(blue / 255),
        green: toLinear(green / 255),
        red: toLinear(red / 255),
      }
}

function component(value: string | undefined, whole: number): number {
  if (value === undefined || value === "none") {
    return 0
  }

  return value.endsWith("%")
    ? (Number.parseFloat(value) / 100) * whole
    : Number.parseFloat(value)
}

function parseMix(source: string): LinearColor | null {
  const [space, ...inputs] = splitTopLevel(source, ",")

  // Only the space every built-in mixes in. Another one is left unjudged.
  if (space !== "in oklab" || inputs.length !== 2) {
    return null
  }

  const [first, second] = inputs.map((input) => ({
    color: parseColor(input.replace(mixPercent, "")),
    percent: mixPercent.exec(input)?.[1],
  }))

  if (!(first.color && second.color)) {
    return null
  }

  const share = first.percent
    ? Number(first.percent) / 100
    : 1 - Number(second.percent ?? 50) / 100
  const alpha = first.color.alpha * share + second.color.alpha * (1 - share)

  if (alpha === 0) {
    return keywords.transparent
  }

  const from = toOklab(first.color)
  const to = toOklab(second.color)
  const weight = (first.color.alpha * share) / alpha
  const mixed = from.map(
    (value, index) => value * weight + to[index] * (1 - weight)
  ) as Oklab

  return fromOklab(mixed, alpha)
}

/** A color as the browser would read it, or null for a form this does not know. */
export function parseColor(source: string): LinearColor | null {
  const value = source.trim()
  const keyword = keywords[value.toLowerCase()]

  if (keyword) {
    return keyword
  }

  const hex = hexPattern.exec(value)?.[1]

  if (hex) {
    return parseHex(hex)
  }

  const [, name, inner] = functionPattern.exec(value) ?? []

  if (!name) {
    return null
  }

  if (name === "color-mix") {
    return parseMix(inner)
  }

  const parts = inner.trim().split(separators)
  const alpha = parts[3] === undefined ? 1 : clamp(component(parts[3], 1))
  let color: LinearColor | null = null

  if (name === "oklch") {
    const chroma = component(parts[1], 0.4)
    const hue = (component(parts[2], 360) * Math.PI) / 180

    color = fromOklab(
      [component(parts[0], 1), chroma * Math.cos(hue), chroma * Math.sin(hue)],
      alpha
    )
  } else if (name === "oklab") {
    color = fromOklab(
      [
        component(parts[0], 1),
        component(parts[1], 0.4),
        component(parts[2], 0.4),
      ],
      alpha
    )
  } else if (name === "rgb" || name === "rgba") {
    const [red, green, blue] = parts.map((part) =>
      toLinear(clamp(component(part, 255) / 255))
    )

    color = { alpha, blue, green, red }
  }

  return color && Object.values(color).every(Number.isFinite) ? color : null
}

/** `top` painted over an opaque `under`, blended the way a browser does. */
export function over(top: LinearColor, under: LinearColor): LinearColor {
  const blend = (above: number, below: number) =>
    toLinear(toGamma(above) * top.alpha + toGamma(below) * (1 - top.alpha))

  return {
    alpha: 1,
    blue: blend(top.blue, under.blue),
    green: blend(top.green, under.green),
    red: blend(top.red, under.red),
  }
}

function luminance({ blue, green, red }: LinearColor): number {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** The WCAG contrast ratio of two opaque colors. */
export function contrast(first: LinearColor, second: LinearColor): number {
  const [light, dark] = [luminance(first), luminance(second)].sort(
    (left, right) => right - left
  )

  return (light + 0.05) / (dark + 0.05)
}

/** How far apart two colors are on their widest channel, out of 255. */
export function channelDistance(
  first: LinearColor,
  second: LinearColor
): number {
  return Math.max(
    ...(["red", "green", "blue"] as const).map(
      (name) => Math.abs(toGamma(first[name]) - toGamma(second[name])) * 255
    )
  )
}
