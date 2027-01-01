import { BufferAttribute, BufferGeometry } from "three"
import type { Triple } from "./math.ts"
import { mix, range, smoothstep } from "./math.ts"

/*
 * The hover cars, nose along positive z, with the underside at y = 0. Every
 * vertex carries a tone, which the paint of the car multiplies, the kind of its
 * surface, and how open the spot is to the sky, from 0 to 1.
 */

/* The numbers are the ones carFragment tells the surfaces apart by. */
const surface = {
  glass: 1,
  headlight: 3,
  paint: 0,
  sign: 6,
  strip: 5,
  tailLight: 4,
  trim: 2,
}

const white: Triple = [1, 1, 1]
const black: Triple = [0.018, 0.02, 0.022]
const grey: Triple = [0.07, 0.078, 0.085]
const dark: Triple = [0.02, 0.024, 0.028]

interface FaceOptions {
  kind?: number
  /* A point on the inner side. The face is turned away from it. */
  middle?: Triple
  open?: number
}

interface SkinOptions {
  isFlipped?: boolean
  kind?: number
  open?: [from: number, to: number]
}

interface BoxOptions {
  kind?: number
  open?: number
  /* How much narrower the top is than the foot, as a share. */
  taper?: number
}

function minus(a: Triple, b: Triple): Triple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function plus(a: Triple, b: Triple): Triple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

function negate([x, y, z]: Triple): Triple {
  return [-x, -y, -z]
}

function dot(a: Triple, b: Triple) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a: Triple, b: Triple): Triple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

/* A piece without an area has no normal. It gets one that points up, because a
 * zero normal turns into bad pixels. */
function unit(v: Triple): Triple {
  const length = Math.hypot(...v)

  return length > 1e-9
    ? [v[0] / length, v[1] / length, v[2] / length]
    : [0, 1, 0]
}

/* The five visible sides of a box, as the numbers of their corners. */
const boxSides = [
  [0, 1, 3, 2],
  [4, 5, 7, 6],
  [0, 2, 6, 4],
  [1, 3, 7, 5],
  [2, 3, 7, 6],
]

function createMesh() {
  const positions: number[] = []
  const normals: number[] = []
  const tones: number[] = []
  const kinds: number[] = []
  const indices: number[] = []

  const point = (
    position: Triple,
    normal: Triple,
    tone: Triple,
    kind: number,
    open: number
  ) => {
    positions.push(...position)
    normals.push(...normal)
    tones.push(...tone)
    kinds.push(kind, open)

    return positions.length / 3 - 1
  }

  /* A flat piece with its corners in order. */
  const face = (
    corners: Triple[],
    tone: Triple,
    { kind = surface.paint, middle = [0, 0.4, 0], open = 1 }: FaceOptions = {}
  ) => {
    const normal = unit(
      cross(minus(corners[1], corners[0]), minus(corners[2], corners[0]))
    )
    const isInward = dot(minus(corners[0], middle), normal) < 0
    const ids = (isInward ? [...corners].reverse() : corners).map((corner) =>
      point(corner, isInward ? negate(normal) : normal, tone, kind, open)
    )

    for (let next = 2; next < ids.length; next += 1) {
      indices.push(ids[0], ids[next - 1], ids[next])
    }
  }

  /* A skin between two rows of points, smooth along the rows and creased at
   * them. */
  const skin = (
    from: Triple[],
    to: Triple[],
    tone: Triple,
    { isFlipped = false, kind = surface.paint, open = [1, 1] }: SkinOptions = {}
  ) => {
    const base = positions.length / 3
    const last = from.length - 1

    for (const index of range(from.length)) {
      const before = Math.max(index - 1, 0)
      const after = Math.min(index + 1, last)
      const along = minus(
        plus(from[after], to[after]),
        plus(from[before], to[before])
      )
      const outward = unit(cross(along, minus(to[index], from[index])))
      const normal = isFlipped ? negate(outward) : outward

      point(from[index], normal, tone, kind, open[0])
      point(to[index], normal, tone, kind, open[1])
    }

    for (const index of range(last)) {
      const first = base + index * 2
      const [second, third] = isFlipped
        ? [first + 1, first + 2]
        : [first + 2, first + 1]

      indices.push(first, second, third, third, second, first + 3)
    }
  }

  const box = (
    [width, height, depth]: Triple,
    [x, y, z]: Triple,
    tone: Triple,
    { kind = surface.paint, open = 1, taper = 0 }: BoxOptions = {}
  ) => {
    const corner = (number: number): Triple => {
      const isRight = number % 2 === 1
      const isTop = number % 4 > 1
      const isFront = number > 3
      const scale = isTop ? 1 - taper : 1

      return [
        x + (isRight ? 0.5 : -0.5) * width * scale,
        y + (isTop ? height : 0),
        z + (isFront ? 0.5 : -0.5) * depth * scale,
      ]
    }

    for (const side of boxSides) {
      face(side.map(corner), tone, {
        kind,
        middle: [x, y + height / 2, z],
        open,
      })
    }
  }

  const finish = () => {
    const geometry = new BufferGeometry()
    const set = (name: string, values: number[], size: number) =>
      geometry.setAttribute(
        name,
        new BufferAttribute(new Float32Array(values), size)
      )

    set("position", positions, 3)
    set("normal", normals, 3)
    set("tone", tones, 3)
    set("kind", kinds, 2)
    geometry.setIndex(indices)

    return geometry
  }

  return { box, face, finish, skin }
}

type Mesh = ReturnType<typeof createMesh>

/* The same row of points on the left and on the right of a car. */
type Sides = [left: Triple[], right: Triple[]]

const sides = [0, 1] as const
const isLeft = (side: number) => side === 0

interface Design {
  /* Where the canopy starts and ends, as shares of the length from the tail. */
  cabin: [start: number, end: number]
  /* The taxi has a lit sign on the roof, the others have a small wing. */
  hasSign?: boolean
  length: number
  /* Heights of the belt line at both ends. The lower nose makes the wedge. */
  noseHeight: number
  /* How much narrower the nose is, as a share. */
  pinch: number
  roofHeight: number
  roofKind: number
  /* The shares of the canopy over which it rises and falls. */
  slope: [rise: number, fall: number]
  tailHeight: number
  width: number
}

/* Steps along the length of the body and of the canopy. */
const bodySteps = 22
const canopySteps = 16

/* Positions along a car are shares of its length from the tail to the nose. */
function createShape(design: Design) {
  const { length, noseHeight, pinch, tailHeight, width } = design
  const halfWidthAt = (share: number) =>
    (width / 2) *
    (1 -
      pinch * Math.max(0, (share - 0.58) / 0.42) ** 2.4 -
      0.09 * Math.max(0, (0.16 - share) / 0.16) ** 2)
  const beltAt = (share: number) =>
    mix(tailHeight, noseHeight, share ** 1.35) +
    0.05 * Math.sin(share * Math.PI)
  const waistAt = (share: number) => mix(0.2, beltAt(share), 0.5)
  /* The underside bends up at both ends. */
  const liftAt = (share: number) =>
    0.16 * Math.max(0, (share - 0.72) / 0.28) ** 2 +
    0.18 * Math.max(0, (0.14 - share) / 0.14) ** 2
  const zAt = (share: number) => (share - 0.5) * length

  /* A row of points on both sides, through x and y at each share. */
  const rows = (
    shares: number[],
    xAt: (share: number) => number,
    yAt: (share: number) => number
  ): Sides => {
    const row = (side: number) =>
      shares.map((share): Triple => [side * xAt(share), yAt(share), zAt(share)])

    return [row(-1), row(1)]
  }

  return { beltAt, halfWidthAt, liftAt, rows, waistAt, zAt }
}

type Shape = ReturnType<typeof createShape>

function addBody(mesh: Mesh, shape: Shape) {
  const { beltAt, halfWidthAt, liftAt, rows, waistAt, zAt } = shape
  const shares = range(bodySteps + 1).map((step) => step / bodySteps)
  const line = (widthShare: number, yAt: (share: number) => number) =>
    rows(shares, (share) => halfWidthAt(share) * widthShare, yAt)

  /* From the underside up to the edge of the hood. */
  const keel = line(0.7, liftAt)
  const sill = line(0.95, (share) => 0.17 + liftAt(share) * 0.7)
  const waist = line(1, waistAt)
  const shoulder = line(0.955, (share) => beltAt(share) - 0.05)
  const belt = line(0.84, beltAt)
  const spine = shares.map(
    (share): Triple => [0, beltAt(share) + 0.05, zAt(share)]
  )

  const wrap = (from: Sides, to: Sides, tone: Triple, options: SkinOptions) => {
    for (const side of sides) {
      mesh.skin(from[side], to[side], tone, {
        ...options,
        isFlipped: isLeft(side),
      })
    }
  }

  wrap(keel, sill, black, { kind: surface.trim, open: [0.25, 0.5] })
  wrap(sill, waist, white, { open: [0.6, 0.9] })
  wrap(waist, shoulder, white, { open: [0.9, 1] })
  wrap(shoulder, belt, white, { open: [1, 1] })
  mesh.skin(belt[0], spine, white, { isFlipped: true })
  mesh.skin(spine, belt[1], white, { isFlipped: true })
  mesh.skin(keel[0], keel[1], black, { kind: surface.trim, open: [0.1, 0.1] })

  /* A thin line of light along the waist. */
  const stripShares = range(13).map((step) => 0.1 + (step / 12) * 0.76)
  const strip = (offset: number) =>
    rows(
      stripShares,
      (share) => halfWidthAt(share) + 0.012,
      (share) => waistAt(share) + offset
    )

  wrap(strip(-0.022), strip(0.022), white, { kind: surface.strip })

  const lines = [keel, sill, waist, shoulder, belt]

  for (const end of [0, bodySteps]) {
    const left = lines.map((row) => row[0][end])
    const right = lines.map((row) => row[1][end]).reverse()

    mesh.face([...left, ...right], end === 0 ? black : dark, {
      kind: surface.trim,
      open: 0.8,
    })
  }
}

/* The canopy: glass all round, a painted or glass roof, and dark posts. */
function addCanopy(mesh: Mesh, design: Design, shape: Shape) {
  const { beltAt, halfWidthAt, rows } = shape
  const { cabin, length, roofHeight, roofKind, slope } = design
  const shares = range(canopySteps + 1).map((step) =>
    mix(cabin[0], cabin[1], step / canopySteps)
  )
  const riseAt = (share: number) => {
    const along = (share - cabin[0]) / (cabin[1] - cabin[0])

    return (
      smoothstep(0, slope[0], along) * (1 - smoothstep(1 - slope[1], 1, along))
    )
  }
  const ring = (widthShare: number, heightShare: number) =>
    rows(
      shares,
      (share) => {
        const rise = riseAt(share)

        return (
          halfWidthAt(share) *
          mix(0.8, widthShare, rise) *
          (1 - 0.1 * (1 - rise))
        )
      },
      (share) =>
        beltAt(share) + 0.015 + roofHeight * riseAt(share) * heightShare
    )
  const sill = ring(0.8, 0)
  const pane = ring(0.72, 0.62)
  const eaves = ring(0.6, 0.94)
  const roof = ring(0.4, 1)

  for (const side of sides) {
    const glass = { isFlipped: isLeft(side), kind: surface.glass }

    mesh.skin(sill[side], pane[side], white, glass)
    mesh.skin(pane[side], eaves[side], white, glass)
  }

  for (const side of sides) {
    mesh.skin(eaves[side], roof[side], white, {
      isFlipped: isLeft(side),
      kind: roofKind,
    })
  }

  mesh.skin(roof[0], roof[1], white, { isFlipped: true, kind: roofKind })

  /* A post stands a little in front of the glass, so that it stays visible. */
  const postStep = Math.round(canopySteps * 0.46)
  const post = (row: Triple[]): Triple[] =>
    [postStep, postStep + 1].map((step, index) => {
      const [x, y, z] = row[step]

      return [x * 1.012, y + 0.008, z - index * 0.55 * (length / bodySteps)]
    })

  for (const side of sides) {
    for (const [from, to] of [
      [sill, pane],
      [pane, eaves],
    ]) {
      mesh.skin(post(from[side]), post(to[side]), black, {
        isFlipped: isLeft(side),
        kind: surface.trim,
      })
    }
  }
}

/* Lamps, a tail bar from side to side, intakes, and the pads it floats on. */
function addDetails(mesh: Mesh, design: Design, shape: Shape) {
  const { beltAt, halfWidthAt, zAt } = shape
  const { cabin, hasSign, length, noseHeight, roofHeight, tailHeight, width } =
    design
  const front = halfWidthAt(1)
  const back = halfWidthAt(0)
  const end = length / 2

  for (const side of [-1, 1]) {
    mesh.box(
      [front * 0.52, 0.075, 0.07],
      [side * front * 0.66, noseHeight - 0.16, end - 0.02],
      white,
      { kind: surface.headlight }
    )
    mesh.box(
      [0.17, 0.26, length * 0.17],
      [side * (width / 2) * 0.97, tailHeight * 0.42, -length * 0.33],
      grey,
      { kind: surface.trim, open: 0.8, taper: 0.2 }
    )
  }

  mesh.box([front * 0.7, 0.022, 0.05], [0, noseHeight - 0.13, end], white, {
    kind: surface.strip,
  })
  mesh.box(
    [back * 1.74, 0.085, 0.06],
    [0, tailHeight - 0.2, -end - 0.01],
    white,
    { kind: surface.tailLight }
  )
  mesh.box([back * 1.3, 0.16, 0.05], [0, 0.22, -end + 0.01], grey, {
    kind: surface.trim,
    open: 0.6,
  })

  for (const side of [-1, 1]) {
    for (const share of [-0.31, 0.3]) {
      mesh.box(
        [width * 0.24, 0.13, length * 0.17],
        [side * width * 0.27, -0.12, share * length],
        grey,
        { kind: surface.trim, open: 0.2, taper: -0.15 }
      )
    }
  }

  if (hasSign) {
    const roofTop = beltAt(0.5) + roofHeight

    mesh.box([0.95, 0.24, 0.34], [0, roofTop, -0.15], white, {
      kind: surface.sign,
    })
    mesh.box([1.15, 0.05, 0.46], [0, roofTop - 0.03, -0.15], black, {
      kind: surface.trim,
    })

    return
  }

  const wing = cabin[0] + 0.02

  mesh.box(
    [width * 0.44, 0.05, 0.3],
    [0, beltAt(wing) + 0.1, zAt(wing) - 0.2],
    black,
    { kind: surface.trim }
  )
}

/* Designs have the size of ordinary cars. The street shows them enlarged a
 * little, because it is seen from high up. */
const scale = 1.16

function buildCar(design: Design) {
  const mesh = createMesh()
  const shape = createShape(design)

  addBody(mesh, shape)
  addCanopy(mesh, design, shape)
  addDetails(mesh, design, shape)

  return mesh.finish().scale(scale, scale, scale)
}

interface CarModel {
  build: () => BufferGeometry
  frontLampHeight: number
  halfLength: number
  halfWidth: number
  hasWarmGlow: boolean
  /* Linear colors. */
  paints: Triple[]
  rearLampHeight: number
}

function createModel(
  design: Design,
  lamps: { front: number; rear: number },
  paints: Triple[]
): CarModel {
  return {
    build: () => buildCar(design),
    frontLampHeight: lamps.front * scale,
    halfLength: (design.length / 2) * scale,
    halfWidth: (design.width / 2) * scale,
    hasWarmGlow: design.hasSign ?? false,
    paints,
    rearLampHeight: lamps.rear * scale,
  }
}

const compact = createModel(
  {
    cabin: [0.14, 0.8],
    length: 4.5,
    noseHeight: 0.58,
    pinch: 0.2,
    roofHeight: 0.66,
    roofKind: surface.glass,
    slope: [0.42, 0.46],
    tailHeight: 0.86,
    width: 2.1,
  },
  { front: 0.46, rear: 0.7 },
  [
    [0.5, 0.53, 0.55],
    [0.035, 0.11, 0.17],
    [0.2, 0.035, 0.03],
    [0.05, 0.055, 0.06],
  ]
)

const sedan = createModel(
  {
    cabin: [0.2, 0.7],
    length: 6.3,
    noseHeight: 0.46,
    pinch: 0.3,
    roofHeight: 0.56,
    roofKind: surface.paint,
    slope: [0.5, 0.48],
    tailHeight: 0.8,
    width: 2.3,
  },
  { front: 0.34, rear: 0.64 },
  [
    [0.045, 0.055, 0.065],
    [0.42, 0.44, 0.45],
    [0.03, 0.075, 0.1],
    [0.13, 0.025, 0.03],
  ]
)

const taxi = createModel(
  {
    cabin: [0.03, 0.87],
    hasSign: true,
    length: 5.5,
    noseHeight: 0.66,
    pinch: 0.17,
    roofHeight: 0.86,
    roofKind: surface.paint,
    slope: [0.1, 0.36],
    tailHeight: 1.02,
    width: 2.25,
  },
  { front: 0.54, rear: 0.86 },
  [
    [0.6, 0.36, 0.035],
    [0.55, 0.57, 0.57],
    [0.6, 0.36, 0.035],
  ]
)

/* By the number that the fleet in traffic.ts names them by. */
export const carModels = [compact, sedan, taxi]
