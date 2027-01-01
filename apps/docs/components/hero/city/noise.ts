import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from "three"
import { smoothstep } from "./math.ts"
import type { Random } from "./random.ts"
import { createRandom } from "./random.ts"

/* Two textures that repeat in both directions without a seam. */

/* One octave of value noise, from 0 to 1, on a tile of size by size. */
function createField(cells: number, size: number, random: Random) {
  const grid = Float32Array.from({ length: cells * cells }, random)
  const field = new Float32Array(size * size)

  for (let y = 0; y < size; y += 1) {
    const gridY = (y / size) * cells
    const cellY = Math.floor(gridY)
    const shareY = smoothstep(0, 1, gridY - cellY)
    const row = (cellY % cells) * cells
    const nextRow = ((cellY + 1) % cells) * cells

    for (let x = 0; x < size; x += 1) {
      const gridX = (x / size) * cells
      const cellX = Math.floor(gridX)
      const shareX = smoothstep(0, 1, gridX - cellX)
      const nextX = (cellX + 1) % cells
      const upper =
        grid[row + cellX] + (grid[row + nextX] - grid[row + cellX]) * shareX
      const lower =
        grid[nextRow + cellX] +
        (grid[nextRow + nextX] - grid[nextRow + cellX]) * shareX

      field[y * size + x] = upper + (lower - upper) * shareY
    }
  }

  return field
}

function createTile(
  data: Uint8ClampedArray<ArrayBuffer>,
  size: number,
  anisotropy: number
) {
  const texture = new DataTexture(new Uint8Array(data.buffer), size, size)

  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = anisotropy
  texture.needsUpdate = true

  return texture
}

const noiseSize = 256
const noiseSeed = 5
const finestCells = 128

/* Four channels of independent noise. The last one has only fine grain. */
export function createNoise() {
  const random = createRandom(noiseSeed)
  const data = new Uint8ClampedArray(noiseSize * noiseSize * 4)

  for (const [channel, coarsest] of [4, 4, 4, 32].entries()) {
    const total = new Float32Array(noiseSize * noiseSize)
    let strength = 0.5

    for (let cells = coarsest; cells <= finestCells; cells *= 2) {
      const field = createField(cells, noiseSize, random)

      for (const [index, value] of field.entries()) {
        total[index] += (value - 0.5) * strength
      }

      strength *= 0.55
    }

    for (const [index, value] of total.entries()) {
      data[index * 4 + channel] = 128 + value * 300
    }
  }

  return createTile(data, noiseSize, 2)
}

const roadSize = 512
const roadSeed = 57

/* Cracks that wander over the tile, as 0 and 1. */
function createCracks(random: Random) {
  const cracks = new Float32Array(roadSize * roadSize)
  const cell = (value: number) =>
    ((Math.floor(value) % roadSize) + roadSize) % roadSize

  for (let crack = 0; crack < 16; crack += 1) {
    let x = random() * roadSize
    let y = random() * roadSize
    let heading = random() * 6.3
    const bend = (random() - 0.5) * 0.05
    const length = 90 + random() * 260

    for (let step = 0; step < length; step += 1) {
      heading += (random() - 0.5) * 0.55 + bend * 0.2
      x += Math.cos(heading)
      y += Math.sin(heading)

      const across = random() < 0.3 ? [0, 1] : [0]

      for (const offsetY of across) {
        for (const offsetX of across) {
          cracks[cell(y + offsetY) * roadSize + cell(x + offsetX)] = 1
        }
      }
    }
  }

  return cracks
}

/* A tile of street. Red is the stones in the asphalt, green the cracks filled
 * with tar, blue broad unevenness, and alpha the bumps that bend reflections. */
export function createRoad() {
  const random = createRandom(roadSeed)
  const fine = createField(256, roadSize, random)
  const stone = createField(128, roadSize, random)
  const lump = createField(32, roadSize, random)
  const broad = createField(8, roadSize, random)
  const soft = createField(5, roadSize, random)
  const cracks = createCracks(random)
  const data = new Uint8ClampedArray(roadSize * roadSize * 4)
  const byte = (offset: number) => (0.5 + offset) * 255

  for (const index of fine.keys()) {
    const stones = stone[index] - 0.5
    const lumps = lump[index] - 0.5

    data[index * 4] = byte(
      (fine[index] - 0.5) * 0.75 + stones * 0.65 + lumps * 0.3
    )
    data[index * 4 + 1] = cracks[index] * 255
    data[index * 4 + 2] = byte(
      (broad[index] - 0.5) * 0.9 + (soft[index] - 0.5) * 0.7
    )
    data[index * 4 + 3] = byte(stones * 0.9 + lumps * 0.5)
  }

  return createTile(data, roadSize, 8)
}
