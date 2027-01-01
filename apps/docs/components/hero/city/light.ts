import type { Blocker, Screen } from "./builder.ts"
import type { Triple } from "./math.ts"
import { range } from "./math.ts"
import { inSlices } from "./slices.ts"

/* The light that the screens throw on the city, with shadows, in a coarse grid
 * over the canyon. */
export const lightVolume = {
  cells: [42, 17, 66] as Triple,
  corner: [-210, 0, -660] as Triple,
  size: [420, 170, 660] as Triple,
}

/* A part of a screen that gives light. */
export interface LightPatch {
  area: number
  middle: Triple
  normalX: number
  normalZ: number
  row: number
  rows: number
  screen: number
}

/* Patches per baked grid, one to a channel. */
export const patchesPerGrid = 4

export function createLightPatches(screens: readonly Screen[]): LightPatch[] {
  return screens.flatMap(({ height, lightRows, middle, width, yaw }, screen) =>
    range(lightRows).map((row) => {
      const normalX = Math.sin(yaw)
      const normalZ = Math.cos(yaw)
      const rowHeight = height / lightRows
      const [x, y, z] = middle

      return {
        area: width * rowHeight,
        middle: [
          x + normalX,
          y + height / 2 - rowHeight * (row + 0.5),
          z + normalZ,
        ],
        normalX,
        normalZ,
        row,
        rows: lightRows,
        screen,
      }
    })
  )
}

function isInside({ cos, half, middle, sin }: Blocker, [x, y, z]: Triple) {
  const dx = x - middle[0]
  const dz = z - middle[2]

  return (
    Math.abs(dx * cos - dz * sin) < half[0] &&
    Math.abs(y - middle[1]) < half[1] &&
    Math.abs(dx * sin + dz * cos) < half[2]
  )
}

/* How far along a ray, in lengths of its direction, the box is, or Infinity. A
 * ray along a side divides by zero, and the infinities give the right answer. */
export function distanceTo(
  { cos, half, middle, sin }: Blocker,
  [x, y, z]: Triple,
  [directionX, directionY, directionZ]: Triple
) {
  const dx = x - middle[0]
  const dy = y - middle[1]
  const dz = z - middle[2]
  const fromX = dx * cos - dz * sin
  const fromZ = dx * sin + dz * cos
  const alongX = directionX * cos - directionZ * sin
  const alongZ = directionX * sin + directionZ * cos
  const x0 = (-half[0] - fromX) / alongX
  const x1 = (half[0] - fromX) / alongX
  const y0 = (-half[1] - dy) / directionY
  const y1 = (half[1] - dy) / directionY
  const z0 = (-half[2] - fromZ) / alongZ
  const z1 = (half[2] - fromZ) / alongZ
  const enters = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1))
  const leaves = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))

  return enters <= leaves && leaves > 0
    ? Math.max(enters, 0)
    : Number.POSITIVE_INFINITY
}

/* Light weaker than this is left out. */
const faintest = 0.002

function bakePatch(
  grid: Float32Array,
  channel: number,
  patch: LightPatch,
  blockers: readonly Blocker[]
) {
  const { area, middle, normalX, normalZ } = patch
  const { cells, corner, size } = lightVolume
  const [countX, countY, countZ] = cells
  const walls = blockers.filter((blocker) => !isInside(blocker, middle))
  let lastWall: Blocker | undefined

  const lightAt = (cell: Triple) => {
    const ray: Triple = [
      cell[0] - middle[0],
      cell[1] - middle[1],
      cell[2] - middle[2],
    ]
    const distanceSquared = ray[0] ** 2 + ray[1] ** 2 + ray[2] ** 2
    const facing =
      (ray[0] * normalX + ray[2] * normalZ) / Math.sqrt(distanceSquared)

    if (facing <= 0) {
      return 0
    }

    const light = (area * facing ** 0.8) / (distanceSquared + area * 0.6)

    if (light < faintest) {
      return 0
    }

    const blocks = (wall: Blocker) =>
      distanceTo(wall, middle, ray) < 0.97 && !isInside(wall, cell)

    /* Cells next to each other are mostly shaded by the same wall. */
    if (lastWall && blocks(lastWall)) {
      return 0
    }

    const nextWall = walls.find(blocks)

    lastWall = nextWall ?? lastWall

    return nextWall ? 0 : light
  }

  return inSlices(range(countZ), (cellZ) => {
    for (let cellY = 0; cellY < countY; cellY += 1) {
      for (let cellX = 0; cellX < countX; cellX += 1) {
        const index = (cellZ * countY + cellY) * countX + cellX

        grid[index * patchesPerGrid + channel] = lightAt([
          corner[0] + ((cellX + 0.5) / countX) * size[0],
          corner[1] + ((cellY + 0.5) / countY) * size[1],
          corner[2] + ((cellZ + 0.5) / countZ) * size[2],
        ])
      }
    }
  })
}

/* How much light of each patch arrives in every cell. */
export async function bakeLight(
  patches: readonly LightPatch[],
  blockers: readonly Blocker[]
) {
  const [countX, countY, countZ] = lightVolume.cells
  const grid = new Float32Array(countX * countY * countZ * patchesPerGrid)

  await Promise.all(
    patches.map((patch, channel) => bakePatch(grid, channel, patch, blockers))
  )

  return grid
}
