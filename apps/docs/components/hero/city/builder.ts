import type { Triple } from "./math.ts"
import { createDice } from "./random.ts"

/*
 * Collects the pieces that the city is made of. Metres, y up. Every piece is
 * one instance of a cube, a rod, a screen or a light.
 */

/* The facades that drawFacade paints, by the number of their texture layer. */
export const facade = {
  bands: 1,
  modules: 4,
  panels: 3,
  plain: 5,
  ribs: 2,
  windows: 0,
}

export interface Box {
  cos: number
  /* How bright the lit windows are. */
  emit: number
  layer: number
  middle: Triple
  seed: number
  sin: number
  size: Triple
  tint: number
}

interface Tube {
  cos: number
  middle: Triple
  sin: number
  size: Triple
  tilt: number
  tint: number
}

/* A mass that casts shadows when the light is baked, and that the lamp of the
 * viewer stops at. */
export interface Blocker {
  cos: number
  half: Triple
  middle: Triple
  sin: number
}

export interface Screen {
  height: number
  /* In how many rows it lights the city. Zero for the far ones. */
  lightRows: number
  middle: Triple
  /* 0 is the hero screen. A higher rank shows a slide from longer ago. */
  rank: number
  width: number
  yaw: number
}

interface Lamp {
  /* Blinks a second. Zero burns steadily. */
  blink: number
  color: Triple
  position: Triple
  size: number
}

interface Vent {
  position: Triple
  size: number
}

/* A piece on the near block that darkens the wall around it. */
export interface Cover {
  half: Triple
  middle: Triple
}

export interface City {
  blockers: Blocker[]
  boxes: Box[]
  covers: Cover[]
  lamps: Lamp[]
  screens: Screen[]
  tubes: Tube[]
  vents: Vent[]
}

interface BoxOptions {
  emit?: number
  /* Casts shadows in the baked light. */
  isBlocker?: boolean
  seed?: number
  tint?: number
}

interface ScreenOptions {
  lightRows: number
  rank: number
  width: number
}

const citySeed = 11

export const red: Triple = [1, 0.09, 0.04]
export const warm: Triple = [1, 0.62, 0.3]

export function createBuilder() {
  const city: City = {
    blockers: [],
    boxes: [],
    covers: [],
    lamps: [],
    screens: [],
    tubes: [],
    vents: [],
  }
  const dice = createDice(citySeed)

  /* A local frame on the ground: x right, y up, z outward from the front. */
  const frame = (originX: number, originZ: number, yaw = 0) => {
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const world = ([x, y, z]: Triple): Triple => [
      originX + x * cos + z * sin,
      y,
      originZ - x * sin + z * cos,
    ]

    return {
      /* x and z are the middle of the box, y is its foot. */
      box(
        [x, y, z]: Triple,
        size: Triple,
        layer: number,
        { emit = 1, isBlocker = false, seed, tint = 1 }: BoxOptions = {}
      ) {
        const middle = world([x, y + size[1] / 2, z])

        city.boxes.push({
          cos,
          emit,
          layer,
          middle,
          seed: seed ?? dice.roll(),
          sin,
          size,
          tint,
        })

        if (isBlocker) {
          const half: Triple = [size[0] / 2, size[1] / 2, size[2] / 2]

          city.blockers.push({ cos, half, middle, sin })
        }
      },
      lamp(position: Triple, size: number, color: Triple, blink = 0) {
        city.lamps.push({ blink, color, position: world(position), size })
      },
      /* A rod between two points. */
      pipe(from: Triple, to: Triple, radius: number, tint = 0.6) {
        const [ax, ay, az] = world(from)
        const [bx, by, bz] = world(to)
        const dx = bx - ax
        const dy = by - ay
        const dz = bz - az
        const flat = Math.hypot(dx, dz)
        const isUpright = flat <= 1e-4

        city.tubes.push({
          cos: isUpright ? 1 : dx / flat,
          middle: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2],
          sin: isUpright ? 0 : dz / flat,
          size: [radius * 2, Math.hypot(dx, dy, dz), radius * 2],
          tilt: Math.atan2(flat, dy),
          tint,
        })
      },
      screen(middle: Triple, { lightRows, rank, width }: ScreenOptions) {
        city.screens.push({
          height: (width * 9) / 16,
          lightRows,
          middle: world(middle),
          rank,
          width,
          yaw,
        })
      },
      /* An upright rod on its foot. */
      tube([x, y, z]: Triple, radius: number, height: number, tint = 0.8) {
        city.tubes.push({
          cos: 1,
          middle: world([x, y + height / 2, z]),
          sin: 0,
          size: [radius * 2, height, radius * 2],
          tilt: 0,
          tint,
        })
      },
      world,
      yaw,
    }
  }

  return { city, dice, frame }
}

export type Builder = ReturnType<typeof createBuilder>
export type Frame = ReturnType<Builder["frame"]>

/* Steel and concrete without windows. */
export function plain(tint?: number): BoxOptions {
  return { emit: 0, tint }
}
