import type { Builder } from "./builder.ts"
import { createBuilder, facade, plain, warm } from "./builder.ts"
import { addHeroTower } from "./hero-tower.ts"
import { range } from "./math.ts"
import { addCables, addNearBlock } from "./near-block.ts"
import {
  arcStart,
  firstLampZ,
  heroAlong,
  place,
  streetLamps,
} from "./street.ts"
import { addCanyon, addSkyline } from "./towers.ts"

/* Lamps along the street, the divider, and grates that steam. */
function addStreetFurniture({ city, frame: createFrame }: Builder) {
  const { height, off, spacing } = streetLamps
  const ground = createFrame(0, 0)

  const addLamp = (along: number, beside: number, hasPost: boolean) => {
    const { x, z } = place(along, beside)

    if (hasPost) {
      ground.tube([x, 0, z], 0.1, height - 0.3, 0.3)
    }

    ground.lamp([x, height, z], 0.7, warm)
  }

  for (const side of [-1, 1]) {
    for (let z = firstLampZ; z > -640; z -= spacing.canyon) {
      addLamp(z - arcStart, side * off, z > -520)
    }
  }

  for (const index of range(5)) {
    addLamp(heroAlong + index * spacing.near, off, true)
  }

  for (let along = -330; along < 220; along += 6) {
    /* The divider leaves a gap for the crossing. */
    if (along < -36 || along > -22) {
      const { dx, dz, x, z } = place(along, 0)

      createFrame(x, z, Math.atan2(dx, dz)).box(
        [0, 0, 0],
        [0.55, 0.8, 5.8],
        facade.plain,
        plain(1.1)
      )
    }
  }

  for (const [along, beside] of [
    [-52, 7.7],
    [30, -11.6],
  ]) {
    const { x, z } = place(along, beside)

    city.vents.push({ position: [x, 0.1, z], size: 0.3 })
  }
}

/* Bridges over the street for walkers, and links between towers high above. */
function addBridges({ frame }: Builder) {
  const ground = frame(0, 0)

  for (const [z, y] of [
    [-268, 9],
    [-430, 12],
    [-590, 10],
    [-820, 12],
  ]) {
    ground.box([-4, y, z], [66, 1.6, 7], facade.plain, plain(0.8))
    ground.box([-4, y + 1.6, z + 3.4], [66, 1.1, 0.3], facade.plain, plain(0.7))

    for (const x of [-33, 24]) {
      ground.box([x, 0, z], [2.4, y, 5], facade.plain, plain(0.8))
    }

    for (let x = -30; x < 24; x += 13) {
      ground.lamp([x, y + 3.2, z + 3], 0.5, warm)
    }
  }

  for (const [y, z, from, to] of [
    [88, -405, -38, 34],
    [120, -470, -40, 34],
    [58, -520, -30, 30],
  ]) {
    const middle = (from + to) / 2

    ground.box([middle, y, z], [to - from, 5, 7], facade.bands, { emit: 1.2 })
    ground.box([middle, y - 1, z], [to - from, 1, 9], facade.plain, plain())
  }
}

/* The dice are shared, so the order of these calls is part of the picture. */
export function buildCity() {
  const builder = createBuilder()

  addNearBlock(builder)
  addHeroTower(builder)
  addCanyon(builder)
  addSkyline(builder)
  addStreetFurniture(builder)
  addBridges(builder)
  addCables(builder)

  return builder.city
}
