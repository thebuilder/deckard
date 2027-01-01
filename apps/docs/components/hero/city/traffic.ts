import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  SphereGeometry,
  Vector3,
  Vector4,
} from "three"
import { carModels } from "./cars.ts"
import type { Triple } from "./math.ts"
import { clamp, range, smoothstep, sum } from "./math.ts"
import { createRandom } from "./random.ts"
import { arcLength, laneWidth, medianHalf, place } from "./street.ts"

/* Everything that flies: craft in lanes through the sky, and the cars of the
 * street. Speeds are in metres a second. */

interface SkyLane {
  count: number
  path: Triple[]
  speed: number
}

/* Lanes through the gap and across the skyline, far enough away to read as
 * lights. */
const skyLanes: SkyLane[] = [
  {
    count: 7,
    path: [
      [-6, 130, -1600],
      [-14, 96, -1100],
      [-10, 78, -760],
      [-6, 82, -560],
      [-16, 120, -440],
      [-60, 190, -420],
    ],
    speed: 22,
  },
  {
    count: 7,
    path: [
      [420, 170, -640],
      [200, 150, -600],
      [60, 110, -540],
      [6, 88, -520],
      [2, 84, -700],
      [-4, 104, -1100],
      [-10, 130, -1600],
    ],
    speed: 24,
  },
  {
    count: 6,
    path: [
      [-620, 158, -560],
      [-300, 150, -520],
      [-60, 148, -500],
      [160, 156, -520],
      [560, 170, -600],
    ],
    speed: 20,
  },
  {
    count: 5,
    path: [
      [620, 210, -900],
      [120, 190, -820],
      [-180, 182, -800],
      [-640, 200, -880],
    ],
    speed: 18,
  },
]

type Flight = (along: number) => number

/* Height over the street along the way. In the canyon a car crosses the
 * footbridges below, above, and below again. */
const overCanyon: Flight = (along) => 60 * smoothstep(-62, -392, along)
const overAvenue: Flight = (along) => 32 * smoothstep(arcLength + 4, 225, along)

interface StreetLane {
  /* The car of this lane that leaves the street on its way or comes down to
   * it. */
  flyer?: { flight: Flight; index: number }
  /* Counted from the middle of the street. */
  lane: number
  models: number[]
  way: 1 | -1
}

const fleet: StreetLane[] = [
  {
    flyer: { flight: overCanyon, index: 1 },
    lane: 0,
    models: [1, 0, 1, 2],
    way: 1,
  },
  { lane: 1, models: [2, 1, 0, 1], way: 1 },
  {
    flyer: { flight: overAvenue, index: 1 },
    lane: 2,
    models: [0, 1, 2, 0],
    way: 1,
  },
  { lane: 3, models: [1, 2, 0, 1], way: 1 },
  {
    flyer: { flight: overCanyon, index: 2 },
    lane: 0,
    models: [1, 2, 0, 1],
    way: -1,
  },
  { lane: 1, models: [0, 1, 2, 1], way: -1 },
  {
    flyer: { flight: overAvenue, index: 0 },
    lane: 2,
    models: [1, 0, 2, 1],
    way: -1,
  },
  { lane: 3, models: [2, 1, 0, 1], way: -1 },
]

export const carCount = sum(fleet.map(({ models }) => models.length))

/* Every lane closes into a ring between these two places along the street. Both
 * are out of view. */
const laneStart = -640
const laneEnd = 260

/* Cars that share a lane keep at least this many seconds apart, and sway by
 * less than the allowance. */
const nearestGap = 2.5
const swayAllowance = 0.9
const minGap = nearestGap + swayAllowance

/* Cars slow down for the bend. */
function speedAt(along: number) {
  return (
    13.5 -
    4.8 *
      smoothstep(-70, -6, along) *
      (1 - smoothstep(arcLength - 12, arcLength + 55, along))
  )
}

function bendAt(along: number) {
  return (
    smoothstep(-10, 12, along) *
    (1 - smoothstep(arcLength - 12, arcLength + 10, along))
  )
}

function wrap(value: number, period: number) {
  return ((value % period) + period) % period
}

/* Joins indexed geometries that carry position and normal. */
function join(parts: BufferGeometry[]) {
  const geometry = new BufferGeometry()
  const indices: number[] = []
  let base = 0

  for (const part of parts) {
    for (const index of part.index?.array ?? []) {
      indices.push(index + base)
    }

    base += part.getAttribute("position").count
  }

  for (const name of ["position", "normal"]) {
    const values = parts.flatMap((part) => [...part.getAttribute(name).array])

    geometry.setAttribute(
      name,
      new BufferAttribute(new Float32Array(values), 3)
    )
  }

  for (const part of parts) {
    part.dispose()
  }

  return geometry.setIndex(indices)
}

/* A craft of the sky lanes: a low hull with a tapered nose along positive z and
 * two ducted pods at the back. */
export function buildCraft() {
  const hull = new SphereGeometry(1, 14, 10)
  const points = hull.getAttribute("position")
  const flatten = (value: number, power: number) =>
    Math.sign(value) * Math.abs(value) ** power

  for (const index of range(points.count)) {
    const x = points.getX(index)
    const y = points.getY(index)
    const z = points.getZ(index)
    const isUpper = y > 0
    const taper = 1 - 0.45 * Math.max(0, z) ** 1.6

    points.setXYZ(
      index,
      flatten(x, 0.7) * 1.55 * taper,
      flatten(y, 0.8) *
        (isUpper ? 1.05 : 0.55) *
        (isUpper ? 1 - 0.5 * Math.max(0, z + 0.1) : 1),
      flatten(z, 0.85) * 4
    )
  }

  hull.computeVertexNormals()

  const pods = [-1, 1].flatMap((side) => [
    new CylinderGeometry(0.62, 0.46, 2.9, 10)
      .rotateX(Math.PI / 2)
      .translate(side * 2, 0.15, -2.1),
    new BoxGeometry(1.2, 0.16, 1.2).translate(side * 1.35, 0.1, -2),
  ])

  return join([hull, ...pods]).scale(1.25, 1.25, 1.25)
}

interface Craft {
  lane: { length: number; points: Vector3[]; speed: number }
  pace: number
  phase: number
  rise: number
  side: number
  start: number
}

const pathSteps = 400

function createCraft(): Craft[] {
  const random = createRandom(23)

  return skyLanes.flatMap(({ count, path, speed }) => {
    const curve = new CatmullRomCurve3(
      path.map((point) => new Vector3(...point))
    )
    const lane = {
      length: curve.getLength(),
      points: curve.getSpacedPoints(pathSteps),
      speed,
    }

    return range(count).map((index) => {
      const start = (index + random() * 0.6) / count
      const pace = 0.92 + random() * 0.16
      const side = (random() - 0.5) * 7
      const rise = (random() - 0.5) * 7
      const phase = random() * 9

      return { lane, pace, phase, rise, side, start }
    })
  })
}

/*
 * Every car follows the same clock along the way, so cars close up in front of
 * the bend and draw apart behind it, and none reaches the next.
 */
function createClock() {
  /* Seconds since laneStart at every metre. */
  const seconds = [0]
  let total = 0

  for (let along = laneStart; along < laneEnd; along += 1) {
    total += 1 / speedAt(along + 0.5)
    seconds.push(total)
  }

  const alongAt = (time: number) => {
    let before = 0
    let after = seconds.length - 1

    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2)

      if (seconds[middle] <= time) {
        before = middle
      } else {
        after = middle
      }
    }

    return (
      laneStart +
      before +
      (time - seconds[before]) / (seconds[after] - seconds[before])
    )
  }

  return { alongAt, total }
}

interface Car {
  along: number
  flight: Flight | null
  model: number
  /* Metres beside the middle of the street. */
  off: number
  pace: number
  paint: Triple
  phase: number
  /* Seconds on the clock when the scene starts. */
  start: number
  sway: number
  way: 1 | -1
}

const fleetSeed = 396

function createCars(total: number): Car[] {
  const random = createRandom(fleetSeed)

  const cars = fleet.flatMap(({ flyer, lane, models, way }) => {
    /* Cars drive in pairs, with a longer gap behind each pair. */
    const gaps = models.map((_, index) =>
      index % 2 === 1 ? minGap + random() * 1.5 : nearestGap + 8 + random() * 9
    )
    const scale =
      (total - models.length * minGap) / sum(gaps.map((gap) => gap - minGap))
    let start = random() * total

    return models.map((model, index): Car => {
      const { paints } = carModels[model]

      start += minGap + (gaps[index] - minGap) * scale

      const phase = random() * 9
      const sway = 0.3 + random() * 0.12

      return {
        along: 0,
        flight: flyer?.index === index ? flyer.flight : null,
        model,
        off: way * (medianHalf + laneWidth * (lane + 0.5)),
        pace: 1.1 - lane * 0.065,
        paint: paints[Math.floor(random() * paints.length)],
        phase,
        start,
        sway,
        way,
      }
    })
  })

  /* In the order of their models, so that each model draws a run of them. */
  return cars.sort((a, b) => a.model - b.model)
}

/*
 * The state of all traffic, in arrays that the instanced geometries read
 * directly. update() writes them for a moment in time.
 */
export function createTraffic() {
  const crafts = createCraft()
  const clock = createClock()
  const cars = createCars(clock.total)
  const sky = {
    beams: new Float32Array(crafts.length * 2),
    count: crafts.length,
    directions: new Float32Array(crafts.length * 3),
    /* One light in front and one at the back of each. */
    lightColors: new Float32Array(crafts.length * 8),
    lightPositions: new Float32Array(crafts.length * 6),
    positions: new Float32Array(crafts.length * 3),
  }
  const street = {
    headBeams: new Float32Array(cars.length * 2),
    headDirections: new Float32Array(cars.length * 3),
    headPositions: new Float32Array(cars.length * 3),
    lampAxes: new Float32Array(cars.length * 8),
    lampColors: new Float32Array(cars.length * 8),
    lampPositions: new Float32Array(cars.length * 6),
    /* Place and heading of every car, for the light it gets on its sides. */
    light: cars.map(() => new Vector4(0, 0, 0, 1)),
    models: cars.map(({ model }) => model),
    paints: new Float32Array(cars.flatMap(({ paint }) => paint)),
    positions: new Float32Array(cars.length * 3),
    /* Half width, half length, a warm or a cool glow, and a phase. */
    shapes: new Float32Array(
      cars.flatMap(({ model, phase }) => {
        const { halfLength, halfWidth, hasWarmGlow } = carModels[model]

        return [halfWidth, halfLength, hasWarmGlow ? 1 : 0, phase]
      })
    ),
    /* Braking, size, height over the street, and light from the car behind. */
    states: new Float32Array(cars.length * 4),
    turns: new Float32Array(cars.length * 4),
  }
  const at = new Vector3()
  const heading = new Vector3()
  const toEye = new Vector3()

  const updateCraft = (
    craft: Craft,
    index: number,
    time: number,
    eye: Vector3,
    beam: number
  ) => {
    const { lane, pace, phase, rise, side, start } = craft
    const share = wrap(start + (time * lane.speed * pace) / lane.length, 1)
    const step = Math.min(share * pathSteps, pathSteps - 0.01)
    const before = Math.floor(step)

    at.lerpVectors(lane.points[before], lane.points[before + 1], step - before)
    heading
      .subVectors(
        lane.points[Math.min(before + 3, pathSteps)],
        lane.points[Math.max(before - 2, 0)]
      )
      .normalize()
    at.x += side
    at.y += rise + Math.sin(time * 0.5 + phase) * 0.8
    heading.y = heading.y * 0.6 - 0.03
    heading.normalize()

    const fade = Math.min(1, share * 20, (1 - share) * 20)

    at.toArray(sky.positions, index * 3)
    heading.toArray(sky.directions, index * 3)
    sky.beams.set([60, beam * fade], index * 2)

    const facing = toEye.subVectors(eye, at).normalize().dot(heading)
    const front = (0.1 + Math.max(0, facing) ** 3 * 2.6) * fade
    const back = Math.max(0, -facing) * 1.1 * fade

    for (const [light, reach] of [4.6, -5].entries()) {
      sky.lightPositions.set(
        [
          at.x + heading.x * reach,
          at.y + heading.y * reach,
          at.z + heading.z * reach,
        ],
        index * 6 + light * 3
      )
    }

    sky.lightColors.set(
      [
        front,
        front * 0.95,
        front * 0.84,
        0.9,
        back,
        back * 0.12,
        back * 0.07,
        0.7,
      ],
      index * 8
    )
  }

  const updateCar = (
    car: Car,
    index: number,
    time: number,
    eye: Vector3,
    beam: number
  ) => {
    const { along, flight, off, pace, phase, way } = car
    const { frontLampHeight, halfLength, halfWidth, rearLampHeight } =
      carModels[car.model]
    const speed = speedAt(along) * pace
    const spot = place(along, off + 0.22 * Math.sin(time * 0.23 + phase * 2))
    const forwardX = spot.dx * way
    const forwardZ = spot.dz * way
    const height = flight?.(along) ?? 0
    const climb = flight
      ? (flight(along + way * 2) - flight(along - way * 2)) / 4
      : 0
    const bob =
      0.05 * Math.sin(time * 1.3 + phase) +
      0.03 * Math.sin(time * 2.1 + phase * 3)

    /* Cars lean into the bend, more when they are faster, and lift the nose to
     * climb. */
    const roll =
      ((-way * bendAt(along) * speed * speed) / (52 + off) / 9.8) * 0.55 +
      0.012 * Math.sin(time * 0.9 + phase)
    const slowing =
      (speed * (speedAt(along - way * 3) - speedAt(along + way * 3))) / 6
    const pitch =
      clamp(climb * 0.8, -0.3, 0.3) -
      slowing * 0.02 +
      0.005 * Math.sin(time * 1.1 + phase)
    const size = Math.max(
      0,
      Math.min(1, (along - laneStart) / 90, (laneEnd - along) / 30)
    )
    const brake = smoothstep(0.25, 0.9, slowing)
    const y = 0.62 + height + bob

    street.positions.set([spot.x, y, spot.z], index * 3)
    street.turns.set([forwardX, forwardZ, pitch, roll], index * 4)
    street.states.set([brake, size, height], index * 4)

    /* Lamps flare towards whoever they face and are faint from the side. */
    toEye.set(eye.x - spot.x, eye.y - y, eye.z - spot.z).normalize()

    const facing = toEye.x * forwardX + toEye.z * forwardZ
    const front = (0.1 + 1.1 * smoothstep(-0.05, 0.9, facing) ** 1.5) * size
    const back =
      (0.06 + 0.94 * smoothstep(0, 0.8, -facing)) * (1 + 1.1 * brake) * size
    const setLamps = (
      end: 0 | 1,
      reach: number,
      lampHeight: number,
      color: [...Triple, size: number]
    ) => {
      street.lampPositions.set(
        [
          spot.x + forwardX * reach,
          y + lampHeight + pitch * reach,
          spot.z + forwardZ * reach,
        ],
        index * 6 + end * 3
      )
      street.lampAxes.set(
        [forwardZ * halfWidth * 0.68, 0, -forwardX * halfWidth * 0.68, end],
        index * 8 + end * 4
      )
      street.lampColors.set(color, index * 8 + end * 4)
    }

    setLamps(0, halfLength, frontLampHeight, [
      front,
      front * 0.97,
      front * 0.9,
      0.2,
    ])
    setLamps(1, -halfLength - 0.05, rearLampHeight, [
      back,
      back * 0.055,
      back * 0.035,
      0.15,
    ])
    street.headPositions.set(
      [
        spot.x + forwardX * halfLength,
        y + frontLampHeight,
        spot.z + forwardZ * halfLength,
      ],
      index * 3
    )
    street.headDirections.set([forwardX, pitch - 0.045, forwardZ], index * 3)
    street.headBeams.set([15, beam * 2 * size], index * 2)
    street.light[index].set(
      spot.x,
      spot.z,
      (forwardX * size) / (1 + height),
      (forwardZ * size) / (1 + height)
    )
  }

  /* How much the headlights of the next car behind shine on this one. */
  const lightFromBehind = (car: Car) => {
    let nearest = 40

    for (const other of cars) {
      const gap = (car.along - other.along) * car.way

      if (other.off === car.off && gap > 0) {
        nearest = Math.min(nearest, gap)
      }
    }

    return nearest < 40 ? 1 / (1 + (nearest / 12) ** 2) : 0
  }

  /* beam is how bright the light cones in the air are. */
  const update = (time: number, eye: Vector3, beam: number) => {
    for (const [index, craft] of crafts.entries()) {
      updateCraft(craft, index, time, eye, beam)
    }

    for (const car of cars) {
      const passed = wrap(
        car.start +
          time * car.pace +
          car.sway * Math.sin(time * 0.31 + car.phase),
        clock.total
      )

      car.along = clock.alongAt(car.way > 0 ? passed : clock.total - passed)
    }

    for (const [index, car] of cars.entries()) {
      updateCar(car, index, time, eye, beam)
      street.states[index * 4 + 3] = lightFromBehind(car)
    }
  }

  return { sky, street, update }
}
