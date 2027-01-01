import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three"
import { facade } from "./builder.ts"
import { createContext } from "./canvas.ts"
import { range } from "./math.ts"
import type { Random } from "./random.ts"
import { createRandom } from "./random.ts"
import { breathe, inSlices } from "./slices.ts"

/*
 * The facades, painted when the scene starts. Every layer is painted three
 * times: as height, as albedo, and as the light of its windows. A layer repeats
 * after `unit` painted units in both directions, and the shaders know how many
 * metres that is.
 */

type Tone = number | string

/* Lamp colors seen through windows. */
const lampColors = [
  "255,178,98",
  "255,196,128",
  "255,210,156",
  "255,226,190",
  "226,234,226",
  "255,168,84",
]

const unit = 1024

/* Steps across a layer. */
function steps(size: number, from = 0) {
  return range(Math.ceil((unit - from) / size)).map(
    (index) => from + index * size
  )
}

function css(tone: Tone) {
  return typeof tone === "number" ? `rgb(${tone},${tone},${tone})` : tone
}

function fill(
  target: CanvasRenderingContext2D,
  tone: Tone,
  x: number,
  y: number,
  width: number,
  height: number
) {
  target.fillStyle = css(tone)
  target.fillRect(x, y, width, height)
}

/* A gradient from side to side, or from top to bottom. */
function ramp(
  target: CanvasRenderingContext2D,
  [x, y, width, height]: [number, number, number, number],
  stops: [at: number, tone: Tone][],
  isVertical = false
) {
  const gradient = isVertical
    ? target.createLinearGradient(0, y, 0, y + height)
    : target.createLinearGradient(x, 0, x + width, 0)

  for (const [at, tone] of stops) {
    gradient.addColorStop(at, css(tone))
  }

  target.fillStyle = gradient
  target.fillRect(x, y, width, height)
}

interface Canvases {
  albedo: CanvasRenderingContext2D
  height: CanvasRenderingContext2D
  light: CanvasRenderingContext2D
}

function createPainter(canvases: Canvases, random: Random) {
  const { albedo, height: relief, light } = canvases

  return {
    ...canvases,
    /* A lit window, with a blind or something in front of the lamp at times. */
    lit(x: number, y: number, width: number, height: number, power: number) {
      const color = lampColors[Math.floor(random() * lampColors.length)]

      fill(light, `rgba(${color},${power})`, x, y, width, height)
      ramp(
        light,
        [x, y, width, height],
        [
          [0, "rgba(0,0,0,0)"],
          [0.3, "rgba(0,0,0,.18)"],
          [1, "rgba(0,0,0,.62)"],
        ],
        true
      )

      if (random() < 0.4) {
        fill(
          light,
          `rgba(0,0,0,${0.35 + random() * 0.4})`,
          x + (random() < 0.5 ? 0 : width * 0.6),
          y,
          width * 0.4,
          height
        )
      }

      if (random() < 0.5) {
        fill(
          light,
          "rgba(0,0,0,.6)",
          x + width * random() * 0.8,
          y + height * (0.45 + random() * 0.2),
          width * (0.1 + random() * 0.2),
          height
        )
      }
    },
    louvre(x: number, y: number, width: number, height: number) {
      fill(relief, 70, x, y, width, height)
      fill(albedo, 46, x, y, width, height)

      for (let slat = y + 1; slat < y + height - 2; slat += 6) {
        fill(relief, 150, x + 1, slat, width - 2, 3)
        fill(albedo, 92, x + 1, slat, width - 2, 2)
      }
    },
    /* A pipe with brackets, over the full height. */
    pipe(x: number, width: number) {
      ramp(
        relief,
        [x, 0, width, unit],
        [
          [0, 120],
          [0.25, 205],
          [0.5, 235],
          [0.75, 205],
          [1, 120],
        ]
      )
      fill(
        albedo,
        `rgba(${70 + random() * 60},${66 + random() * 50},${60 + random() * 40},.8)`,
        x,
        0,
        width,
        unit
      )

      for (const bracket of steps(62, 20)) {
        fill(relief, 250, x - 2, bracket, width + 4, 5)
        fill(albedo, 60, x - 2, bracket + 5, width + 4, 2)
      }
    },
    random,
    seam(x: number, y: number, width: number, height: number) {
      fill(relief, 92, x, y, width, height)
      fill(albedo, 62, x, y, width, height)
    },
    /* What rain washes out from under a ledge. */
    stain(
      x: number,
      y: number,
      width: number,
      height: number,
      strength: number
    ) {
      ramp(
        albedo,
        [x, y, width, height],
        [
          [0, `rgba(20,17,14,${strength})`],
          [1, "rgba(20,17,14,0)"],
        ],
        true
      )
    },
  }
}

type Painter = ReturnType<typeof createPainter>

/* Single windows with sills, some with an air conditioner below. */
function paintWindows(painter: Painter) {
  const {
    albedo,
    height: relief,
    light,
    lit,
    pipe,
    random,
    seam,
    stain,
  } = painter
  const cells = steps(64)

  for (const y of cells) {
    for (const x of cells) {
      fill(albedo, 112 + random() * 34, x, y, 64, 64)
    }
  }

  for (const y of steps(128)) {
    seam(0, y, unit, 2)
  }

  const width = 34
  const height = 32

  const paintWindow = (x: number, y: number) => {
    const foot = y + height

    fill(relief, 176, x - 4, y - 4, width + 8, height + 8)
    fill(relief, 50, x, y, width, height)
    fill(albedo, 24, x, y, width, height)
    fill(relief, 200, x - 6, foot, width + 12, 4)
    fill(albedo, 160, x - 6, foot, width + 12, 2)
    stain(x - 2, foot + 4, width + 4, 30, 0.28 + random() * 0.3)

    if (random() < 0.34) {
      lit(x, y, width, height, 0.35 + random() * 0.65)
    }

    fill(relief, 120, x + width / 2 - 1, y, 2, height)
    fill(light, 0, x + width / 2 - 1, y, 2, height)

    if (random() < 0.24) {
      fill(relief, 236, x + 4, foot + 3, 16, 11)
      fill(albedo, 148, x + 4, foot + 3, 16, 11)
      fill(albedo, 50, x + 7, foot + 6, 7, 6)
      stain(x + 5, foot + 14, 14, 40, 0.5)
    }
  }

  for (const y of cells) {
    for (const x of cells) {
      paintWindow(x + 15, y + 14)
    }
  }

  for (const x of steps(256)) {
    ramp(
      relief,
      [x - 6, 0, 12, unit],
      [
        [0, "#b0b0b0"],
        [0.3, "#eee"],
        [0.7, "#eee"],
        [1, "#b0b0b0"],
      ]
    )
    fill(albedo, 118, x - 6, 0, 12, unit)
  }

  pipe(516, 7)
  pipe(900, 5)
}

/* Bands of glass from side to side, with one storey of louvres. */
function paintBands(painter: Painter) {
  const {
    albedo,
    height: relief,
    light,
    lit,
    louvre,
    random,
    seam,
    stain,
  } = painter

  /* Offices are lit in runs of neighboring panes. */
  const paintLights = (y: number) => {
    let x = 0

    while (x < unit) {
      const panes = 1 + Math.floor(random() * random() * 9)
      const isLit = random() < 0.36
      const power = 0.3 + random() * 0.6

      for (let pane = 0; pane < panes && x < unit; pane += 1) {
        if (isLit && random() < 0.9) {
          lit(x, y, 16, 32, power)
        }

        x += 16
      }
    }
  }

  const paintBand = (y: number) => {
    fill(relief, 46, 0, y + 12, unit, 32)
    fill(albedo, 20, 0, y + 12, unit, 32)
    fill(relief, 190, 0, y + 44, unit, 5)
    fill(albedo, 150, 0, y + 44, unit, 2)
    stain(0, y + 49, unit, 15, 0.35)

    for (const x of steps(64)) {
      if (random() < 0.5) {
        stain(x + random() * 50, y + 47, 6 + random() * 20, 17, 0.5)
      }
    }

    paintLights(y + 12)

    for (const x of steps(16)) {
      const isMain = x % 64 === 0
      const width = isMain ? 4 : 2

      fill(relief, isMain ? 170 : 110, x, y + 12, width, 32)
      fill(light, 0, x, y + 12, width, 32)
      fill(albedo, 70, x, y + 12, width, 32)
    }

    for (const x of steps(128, 32)) {
      seam(x, y + 49, 2, 27)
    }
  }

  for (const y of steps(64)) {
    fill(albedo, 108 + random() * 20, 0, y, unit, 64)

    if (y === 448) {
      for (const x of steps(64)) {
        louvre(x + 3, y + 6, 58, 52)
      }
    } else {
      paintBand(y)
    }
  }
}

/* Upright ribs with narrow windows between them. */
function paintRibs(painter: Painter) {
  const { albedo, height: relief, light, lit, random, stain } = painter

  fill(relief, 60, 0, 0, unit, unit)
  fill(albedo, 76, 0, 0, unit, unit)

  for (const y of steps(64)) {
    fill(relief, 96, 0, y, unit, 14)
    fill(albedo, 100, 0, y, unit, 14)

    for (const x of steps(32)) {
      fill(albedo, 18, x + 9, y + 15, 22, 46)

      if (random() < 0.3) {
        lit(x + 9, y + 15, 22, 46, 0.3 + random() * 0.6)
      }
    }
  }

  for (const x of steps(32)) {
    const width = x % 256 === 0 ? 14 : 8

    ramp(
      relief,
      [x, 0, width, unit],
      [
        [0, "#9a9a9a"],
        [0.25, "#f0f0f0"],
        [0.75, "#f0f0f0"],
        [1, "#9a9a9a"],
      ]
    )
    fill(albedo, 120 + random() * 26, x, 0, width, unit)
    fill(light, 0, x, 0, width, unit)
  }

  for (const y of [256, 768]) {
    fill(relief, 240, 0, y, unit, 18)
    fill(albedo, 138, 0, y, unit, 18)
    fill(light, 0, 0, y, unit, 18)
    stain(0, y + 18, unit, 60, 0.5)
  }
}

/* Concrete panels with bolts, louvres, hatches, and pipes. */
function paintPanels(painter: Painter) {
  const {
    albedo,
    height: relief,
    lit,
    louvre,
    pipe,
    random,
    seam,
    stain,
  } = painter

  const paintPanel = (x: number, y: number) => {
    fill(albedo, 104 + random() * 40, x, y, 128, 64)
    fill(relief, 124 + random() * 9, x, y, 128, 64)
    seam(x, y, 128, 2)
    seam(x, y, 2, 64)

    for (const [boltX, boltY] of [
      [18, 16],
      [110, 16],
      [18, 48],
      [110, 48],
    ]) {
      fill(relief, 70, x + boltX, y + boltY, 3, 3)
      fill(albedo, 50, x + boltX, y + boltY, 3, 3)
      stain(x + boltX, y + boltY + 3, 3, 22, 0.35)
    }

    for (let board = 0; board < 64; board += 8) {
      fill(albedo, `rgba(0,0,0,${random() * 0.07})`, x, y + board, 128, 4)
    }
  }

  for (const y of steps(64)) {
    for (const x of steps(128)) {
      paintPanel(x, y)
    }
  }

  for (let vent = 0; vent < 9; vent += 1) {
    const x = Math.floor(random() * 15) * 64 + 8
    const y = Math.floor(random() * 15) * 64 + 10

    louvre(x, y, 48, 44)
    stain(x, y + 44, 48, 90, 0.45)
  }

  for (let hatch = 0; hatch < 22; hatch += 1) {
    const x = Math.floor(random() * 31) * 32 + 8
    const y = Math.floor(random() * 15) * 64 + 18

    fill(relief, 168, x - 2, y - 2, 20, 24)
    fill(relief, 50, x, y, 16, 20)
    fill(albedo, 26, x, y, 16, 20)

    if (random() < 0.5) {
      lit(x, y, 16, 20, 0.5 + random() * 0.5)
    }

    stain(x, y + 22, 16, 44, 0.4)
  }

  for (const x of [74, 84, 330, 612, 626, 640, 874]) {
    pipe(x, 6 + Math.floor(random() * 4))
  }

  for (const y of [300, 812]) {
    fill(relief, 226, 0, y, unit, 9)
    fill(albedo, 92, 0, y, unit, 9)
    fill(albedo, 60, 0, y + 9, unit, 4)
    stain(0, y + 12, unit, 50, 0.35)
  }

  for (let streak = 0; streak < 40; streak += 1) {
    stain(
      random() * 1000,
      random() * 900,
      4 + random() * 26,
      60 + random() * 200,
      0.12 + random() * 0.25
    )
  }
}

/* Dwelling modules that stand out from the wall by different amounts. */
function paintModules(painter: Painter) {
  const { albedo, height: relief, light, lit, pipe, random, stain } = painter

  const paintWideWindow = (x: number, y: number) => {
    const width = 44 + random() * 36

    fill(relief, 60, x, y, width, 30)
    fill(albedo, 22, x, y, width, 30)

    if (random() < 0.52) {
      lit(x, y, width, 30, 0.35 + random() * 0.6)
    }

    fill(light, 0, x + width / 2, y, 2, 30)
  }

  const paintThreeWindows = (left: number, y: number) => {
    for (const x of [left, left + 30, left + 60]) {
      fill(relief, 60, x, y, 20, 26)
      fill(albedo, 22, x, y, 20, 26)

      if (random() < 0.42) {
        lit(x, y, 20, 26, 0.3 + random() * 0.7)
      }
    }
  }

  const paintModule = (x: number, y: number) => {
    const kind = random()
    const inset = 6 + Math.floor(random() * 12)
    const tone = 90 + random() * 60
    const front = 150 + random() * 90
    const left = x + inset
    const width = 128 - inset * 1.6
    const ledge = 128 - inset * 1.4

    fill(relief, 62, x, y, 128, 64)
    fill(albedo, 54, x, y, 128, 64)
    fill(relief, front, left, y + 5, width, 52)
    fill(albedo, tone, left, y + 5, width, 52)

    if (kind < 0.5) {
      paintWideWindow(left + 12, y + 14)
    } else {
      paintThreeWindows(left + 8, y + 15)
    }

    if (random() < 0.5) {
      fill(relief, 245, left - 2, y + 44, ledge, 3)
      fill(albedo, 140, left - 2, y + 44, ledge, 3)
    }

    if (random() < 0.3) {
      fill(relief, 240, x + 100, y + 30, 16, 14)
      fill(albedo, 130, x + 100, y + 30, 16, 14)
    }

    stain(left, y + 50, 100, 14, 0.5)
  }

  for (const y of steps(64)) {
    for (const x of steps(128)) {
      paintModule(x, y)
    }
  }

  for (const x of steps(256, 124)) {
    pipe(x, 9)
  }
}

/* Cast concrete in large fields, for everything without windows. */
function paintPlain({ albedo, random, seam, stain }: Painter) {
  for (const y of steps(128)) {
    for (const x of steps(128)) {
      fill(albedo, 116 + random() * 26, x, y, 128, 128)
      seam(x, y, 128, 1.5)
      seam(x, y, 1.5, 128)
    }
  }

  for (let streak = 0; streak < 46; streak += 1) {
    stain(
      random() * 1000,
      random() * 900,
      6 + random() * 40,
      40 + random() * 160,
      0.08 + random() * 0.2
    )
  }
}

/* In the order of the layers, which is also the order of the random numbers. */
const facadePaints = [
  { layer: facade.windows, paint: paintWindows },
  { layer: facade.bands, paint: paintBands },
  { layer: facade.ribs, paint: paintRibs },
  { layer: facade.panels, paint: paintPanels },
  { layer: facade.modules, paint: paintModules },
  { layer: facade.plain, paint: paintPlain },
]

function createTexture(data: Uint8Array<ArrayBuffer>, size: number) {
  const texture = new DataArrayTexture(data, size, size, facadePaints.length)

  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true

  /* The graphics card has its own copy from then on. */
  texture.onUpdate = () => {
    texture.image.data = null
  }

  return texture
}

const grainCount = 4096

/* Darker than this, and deeper, counts as glass. */
const glassAlbedo = 34
const glassHeight = 80

/* Turns the painted height and albedo of one layer into normals, albedo and
 * glass, one channel each and two for the normal. */
async function writeSurface(
  out: Uint8ClampedArray,
  relief: Uint8ClampedArray,
  albedo: Uint8ClampedArray,
  size: number,
  grain: Float32Array
) {
  const slope = 0.5 * (size / unit)

  await inSlices(range(size), (y) => {
    const row = y * size
    const above = ((y + size - 1) % size) * size
    const below = ((y + 1) % size) * size

    for (let x = 0; x < size; x += 1) {
      const pixel = (row + x) * 4
      const left = (row + ((x + size - 1) % size)) * 4
      const right = (row + ((x + 1) % size)) * 4
      const grit =
        grain[(x * 37 + y * 101 + Math.floor((x * y) / 8)) % grainCount]
      const tone = albedo[pixel]
      const isGlass = tone < glassAlbedo && relief[pixel] < glassHeight

      out[pixel] = 128 + (relief[left] - relief[right]) * slope + grit * 9
      out[pixel + 1] =
        128 +
        (relief[(below + x) * 4] - relief[(above + x) * 4]) * slope +
        grit * 7
      out[pixel + 2] = tone + grit * 22
      out[pixel + 3] = isGlass ? 255 : 0
    }
  })
}

const facadeSeed = 77

/* Two texture arrays: the surface (normal, albedo, glass) and window light. */
export async function createFacades(size: number) {
  const layerBytes = size * size * 4
  const random = createRandom(facadeSeed)
  const grain = Float32Array.from({ length: grainCount }, () => random() - 0.5)
  const surface = new Uint8Array(layerBytes * facadePaints.length)
  const light = new Uint8Array(layerBytes * facadePaints.length)
  const canvases = {
    albedo: createContext(size, size),
    height: createContext(size, size),
    light: createContext(size, size),
  }
  const painter = createPainter(canvases, random)

  for (const context of Object.values(canvases)) {
    context.scale(size / unit, size / unit)
  }

  for (const { layer, paint } of facadePaints) {
    // biome-ignore lint/performance/noAwaitInLoops: the layers share the canvases and the random numbers
    await breathe()
    fill(canvases.height, 128, 0, 0, unit, unit)
    fill(canvases.albedo, 128, 0, 0, unit, unit)
    fill(canvases.light, 0, 0, 0, unit, unit)
    paint(painter)

    const read = (context: CanvasRenderingContext2D) =>
      context.getImageData(0, 0, size, size).data
    const start = layer * layerBytes

    light.set(read(canvases.light), start)
    await writeSurface(
      new Uint8ClampedArray(surface.buffer, start, layerBytes),
      read(canvases.height),
      read(canvases.albedo),
      size,
      grain
    )
  }

  const surfaceTexture = createTexture(surface, size)
  const lightTexture = createTexture(light, size)

  lightTexture.colorSpace = SRGBColorSpace

  return { light: lightTexture, surface: surfaceTexture }
}
