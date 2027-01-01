import type { Builder, Frame } from "./builder.ts"
import { facade, plain, red } from "./builder.ts"
import type { Triple } from "./math.ts"
import { range } from "./math.ts"

/* The near block at the lower left. The page's copy stands on its front wall.
 * x = 0 is the corner at the street, z = 0 the front. */
export const nearBlock = { height: 46.5, x: -10.6, z: -52 }

const { height, x: blockX, z: blockZ } = nearBlock
const width = 150
const roofTop = height + 1.3

const metal = plain(1.3)
const shadow = plain(0.22)

/* Where the concrete ribs of the side wall stand. */
const ribs = [-9, -17.5, -26, -34.5]

interface Conditioner {
  /* With a louvred end, pipes down the wall, and a grille. */
  isComplete: boolean
  width: number
  y: number
  z: number
}

const conditioners: Conditioner[] = [
  { isComplete: true, width: 5.4, y: 35.5, z: -12.5 },
  { isComplete: true, width: 6.2, y: 24.4, z: -21.6 },
  { isComplete: true, width: 5, y: 8.2, z: -12.8 },
  { isComplete: false, width: 5, y: 16.6, z: -30 },
  { isComplete: false, width: 4, y: 38, z: -31 },
]

function addConditionerEnd(
  frame: Frame,
  { width: caseWidth, y, z }: Conditioner
) {
  const end = z + caseWidth / 2

  frame.box(
    [1.75, y + 0.35, end + 0.01],
    [1.8, 2.5, 0.06],
    facade.plain,
    shadow
  )

  for (const slat of range(9)) {
    frame.box(
      [1.75, y + 0.42 + slat * 0.27, end + 0.07],
      [1.78, 0.1, 0.12],
      facade.plain,
      metal
    )
  }

  frame.box(
    [1.05, y + 1.1, end + 0.1],
    [0.5, 0.8, 0.16],
    facade.plain,
    plain(0.8)
  )

  for (const [offset, drop] of [
    [0.45, 9],
    [0.7, 12],
  ]) {
    frame.pipe(
      [offset + 0.4, y + 0.6, end + 0.25],
      [0.3, y - 0.6, end + offset],
      0.07,
      0.5
    )
    frame.tube(
      [0.3, Math.max(0, y - 0.6 - drop), end + offset],
      0.07,
      Math.min(drop, y - 0.6),
      0.5
    )
  }

  for (const bar of range(5)) {
    frame.box(
      [3.14, y + 0.6 + bar * 0.5, z],
      [0.05, 0.05, caseWidth * 0.94],
      facade.plain,
      metal
    )
  }
}

/* An air conditioner on the side wall: casing and lid, two fans behind guards,
 * and brackets. */
function addConditioner(
  { city }: Builder,
  frame: Frame,
  conditioner: Conditioner
) {
  const { isComplete, width: caseWidth, y, z } = conditioner

  frame.box([1.75, y, z], [2.2, 3.2, caseWidth], facade.plain, metal)
  frame.box(
    [1.8, y + 3.2, z],
    [2.6, 0.18, caseWidth + 0.4],
    facade.plain,
    metal
  )
  city.covers.push({
    half: [1.1, 1.6, caseWidth / 2],
    middle: frame.world([1.75, y + 1.6, z]),
  })
  frame.box(
    [1.75, y - 0.28, z],
    [2.5, 0.28, caseWidth + 0.2],
    facade.plain,
    plain(0.7)
  )

  for (const side of [-0.36, 0.36]) {
    const bracket = z + side * caseWidth

    frame.pipe([0.2, y - 2.3, bracket], [2.7, y - 0.3, bracket], 0.09, 0.5)
    frame.box(
      [1.4, y - 0.5, bracket],
      [2.8, 0.22, 0.22],
      facade.plain,
      plain(0.6)
    )
  }

  for (const side of [-0.24, 0.24]) {
    const fan = z + side * caseWidth
    const disc = (from: number, to: number, radius: number, tint: number) =>
      frame.pipe([from, y + 1.6, fan], [to, y + 1.6, fan], radius, tint)

    disc(2.8, 2.98, 1.18, 0.9)
    disc(2.9, 3.02, 1.02, 0.14)
    disc(3, 3.1, 0.26, 0.8)
  }

  if (isComplete) {
    addConditionerEnd(frame, conditioner)
  }
}

function addWalls(builder: Builder, frame: Frame) {
  const { city, dice } = builder
  const centre = -width / 2
  const ledge = (y: number, size: Triple, z = -21.2) =>
    frame.box([centre, y, z], size, facade.plain, plain())

  frame.box([centre, 0, -21], [width, height, 42], facade.panels, {
    emit: 0.55,
    isBlocker: true,
    seed: 0.137,
    tint: 0.92,
  })
  ledge(height - 0.2, [width + 1.4, 1.5, 43.6], -21)
  ledge(12.6, [width + 1.6, 0.7, 42])
  ledge(31.5, [width + 1.2, 0.5, 42])

  for (const z of [-0.2, -41.8]) {
    frame.box([-0.3, 0, z], [1.8, height + 1.6, 1.8], facade.plain, plain())
  }

  for (const z of ribs) {
    frame.box([0.2, 0, z], [1.1, height, 0.9], facade.plain, plain())
  }

  dice.skip(10)
  dice.apart(21, () => {
    for (const conditioner of conditioners) {
      addConditioner(builder, frame, conditioner)
    }
  })

  /* Downpipes. */
  frame.tube([1, 0, -5], 0.45, height + 2)
  frame.tube([1.1, 0, -6.4], 0.3, height - 4)
  frame.tube([1, 10, -38], 0.5, 30)

  for (const x of [-3.2, -4.2]) {
    frame.tube([x, 0, 0.5], 0.28, height)
  }

  for (const [y, thickness] of [
    [12.6, 0.7],
    [31.5, 0.5],
    [46.3, 1.5],
  ]) {
    city.covers.push({
      half: [width / 2 + 0.8, thickness / 2, 21],
      middle: [blockX - width / 2, y + thickness / 2, -73.2],
    })
  }

  for (const z of ribs) {
    city.covers.push({
      half: [0.55, 24, 0.45],
      middle: [-10.4, 24, blockZ + z],
    })
  }

  for (const z of [-0.2, -41.8]) {
    city.covers.push({
      half: [0.9, 24, 0.9],
      middle: [-10.9, 24, blockZ + z],
    })
  }
}

/* The roof is seen almost edge on, against the lit haze. */
function addRoofline({ city }: Builder, frame: Frame) {
  const y = roofTop

  /* A plant room with two vents, a tank, a duct with three caps, and a hut. */
  frame.box([-9, y, -14], [7.5, 3.2, 6], facade.panels, { emit: 0.8 })
  frame.box([-9, y + 3.2, -14], [8.3, 0.4, 6.8], facade.plain, plain())
  frame.tube([-7.4, y + 3.6, -14], 0.7, 1.8)
  frame.tube([-10.2, y + 3.6, -14], 0.7, 1.3)
  frame.tube([-17.5, y + 1.5, -18], 2.2, 3.4, 0.75)
  frame.box([-17.5, y, -18], [3.6, 1.5, 3.6], facade.plain, plain())
  frame.tube([-17.5, y + 4.9, -18], 1, 0.4)
  frame.box([-30, y, -12], [9, 2.2, 5], facade.plain, plain())

  for (const x of [-32.6, -30, -27.4]) {
    frame.tube([x, y + 2.2, -12], 0.95, 0.9, 0.5)
  }

  frame.box([-42, y, -20], [8, 5.2, 9], facade.windows, { emit: 0.9 })
  frame.box([-42, y + 5.2, -20], [9, 0.5, 10], facade.plain, plain())
  frame.pipe([-26, y + 0.7, -9], [-4, y + 0.7, -9], 0.32)
  frame.pipe([-26, y + 1.5, -9.6], [-4, y + 1.5, -9.6], 0.22)

  for (const x of [-25, -18, -11, -5]) {
    frame.box([x, y, -9.3], [0.3, 1.9, 1.3], facade.plain, plain())
  }

  /* The mast stands in the gap between the big board and the canyon. Cables
   * start at its head and at a post. */
  frame.tube([-10.4, y, -38], 0.28, 9, 0.35)
  frame.tube([-10.4, y + 9, -38], 0.12, 7, 0.35)

  for (const [rise, reach] of [
    [7, 1.3],
    [10, 1],
    [13, 0.6],
  ]) {
    frame.pipe(
      [-10.4 - reach, y + rise, -38],
      [-10.4 + reach, y + rise, -38],
      0.07,
      0.35
    )
  }

  frame.lamp([-10.4, y + 16.2, -38], 0.5, red, 0.37)
  frame.tube([-1.6, y, -10.5], 0.2, 5.4, 0.4)
  frame.pipe([-1.6, y + 3.4, -10.5], [-3.4, y, -10.5], 0.12, 0.4)
  frame.pipe([-1.6, y + 5.1, -11.4], [-1.6, y + 5.1, -9.6], 0.1, 0.4)

  for (let x = -1; x > -48; x -= 2.4) {
    frame.box([x, y, -0.1], [0.09, 1.15, 0.09], facade.plain, plain(0.4))
  }

  frame.pipe([-48, y + 1.15, -0.1], [0, y + 1.15, -0.1], 0.05, 0.4)
  frame.pipe([-48, y + 0.6, -0.1], [0, y + 0.6, -0.1], 0.04, 0.4)
  city.vents.push({ position: frame.world([-3, y, -31]), size: 0.5 })
}

/* From the head of the mast and the post to the towers behind. */
const cables: { from: Triple; sag: number; to: Triple }[] = [
  { from: [-12.2, 52.9, -61.7], sag: 13, to: [20, 92, -214] },
  { from: [-12.2, 52.9, -63.3], sag: 16, to: [22, 88, -214] },
  { from: [-21, 60.6, -90], sag: 15, to: [-36.5, 104, -358] },
]

const cablePieces = 18

export function addCables(builder: Builder) {
  const frame = builder.frame(0, 0)

  for (const { from, sag, to } of cables) {
    const at = (piece: number): Triple => {
      const share = piece / cablePieces

      return [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share - Math.sin(Math.PI * share) * sag,
        from[2] + (to[2] - from[2]) * share,
      ]
    }

    for (const piece of range(cablePieces)) {
      frame.pipe(at(piece), at(piece + 1), 0.07, 0.2)
    }
  }
}

export function addNearBlock(builder: Builder) {
  const frame = builder.frame(blockX, blockZ)

  addWalls(builder, frame)
  addRoofline(builder, frame)
}
