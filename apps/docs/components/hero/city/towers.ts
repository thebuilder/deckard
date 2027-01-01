import type { Builder, Frame } from "./builder.ts"
import { facade, plain, red } from "./builder.ts"

const { bands, modules, panels, ribs, windows } = facade

interface Roof {
  depth: number
  width: number
  x: number
  y: number
  z: number
}

/* Roof machinery: parapet, tanks, plant boxes, ducts, and an aerial. */
export function addRoof(
  { dice }: Builder,
  frame: Frame,
  { depth, width, x, y, z }: Roof,
  amount: number,
  mast: number
) {
  const parapet = (
    px: number,
    pz: number,
    parapetWidth: number,
    parapetDepth: number
  ) =>
    frame.box(
      [px, y, pz],
      [parapetWidth, 1.3, parapetDepth],
      facade.plain,
      plain()
    )

  parapet(x, z + depth / 2, width + 0.8, 0.5)
  parapet(x, z - depth / 2, width + 0.8, 0.5)
  parapet(x - width / 2, z, 0.5, depth)
  parapet(x + width / 2, z, 0.5, depth)

  for (let index = 0; index < amount; index += 1) {
    const px = x + dice.range(-0.4, 0.4) * width
    const pz = z + dice.range(-0.38, 0.38) * depth
    const kind = dice.roll()

    if (kind < 0.45) {
      const plantWidth = dice.range(3, 9)
      const plantHeight = dice.range(2, 6)

      frame.box(
        [px, y, pz],
        [plantWidth, plantHeight, dice.range(3, 7)],
        dice.pick([panels, facade.plain, modules]),
        { emit: 0.5 }
      )

      if (dice.roll() < 0.5) {
        frame.tube(
          [px, y + plantHeight, pz],
          dice.range(0.5, 1.2),
          dice.range(1, 3)
        )
      }
    } else if (kind < 0.7) {
      const radius = dice.range(1.6, 3)

      frame.tube([px, y + 1.5, pz], radius, dice.range(3, 5.5), 0.7)
      frame.box(
        [px, y, pz],
        [radius * 1.6, 1.5, radius * 1.6],
        facade.plain,
        plain()
      )
    } else {
      frame.pipe(
        [px - 5, y + 1.2, pz],
        [px + 6, y + 1.2, pz + dice.range(-2, 2)],
        dice.range(0.3, 0.7)
      )
    }
  }

  if (!mast) {
    return
  }

  const mastX = x + dice.range(-0.25, 0.25) * width
  const mastZ = z + dice.range(-0.2, 0.2) * depth

  frame.tube([mastX, y, mastZ], 0.45, mast * 0.55, 0.4)
  frame.tube([mastX, y + mast * 0.55, mastZ], 0.2, mast * 0.45, 0.4)

  for (const share of [0.3, 0.5, 0.72]) {
    frame.pipe(
      [mastX - 1.8, y + mast * share, mastZ],
      [mastX + 1.8, y + mast * share, mastZ],
      0.1,
      0.4
    )
  }

  frame.lamp([mastX, y + mast + 0.3, mastZ], 1.1, red, 0.1 + dice.roll())

  if (mast > 26) {
    frame.lamp([mastX, y + mast * 0.5, mastZ], 0.8, red, 0.1 + dice.roll())
  }
}

interface TowerOptions {
  /* 2 is near, 1 is further down the canyon, 0 is in the haze. */
  detail?: 0 | 1 | 2
  emit?: number
  layer?: number
  mast?: number
  /* How many shafts stand on each other. */
  steps?: number
  tint?: number
  yaw?: number
}

/* One shaft of a tower. */
interface Shaft {
  base: number
  depth: number
  height: number
  width: number
  x: number
  z: number
}

interface ShaftLook {
  detail: 0 | 1 | 2
  emit: number
  tint: number
}

/* Rooms that hang on the front and the sides. */
function addPods(
  { dice }: Builder,
  frame: Frame,
  { base, depth, height, width, x, z }: Shaft,
  { detail, emit, tint }: ShaftLook
) {
  const podKinds = [modules, modules, windows, panels, bands]
  const podCount = Math.round(height / (detail > 1 ? 14 : 26))

  for (let index = 0; index < podCount; index += 1) {
    const side = dice.roll()
    const podHeight = dice.range(4, 22)
    const podWidth = dice.range(6, 18)
    const y = base + dice.range(0.05, 0.92) * height
    const podDepth = dice.range(2, 6)

    if (side < 0.5) {
      frame.box(
        [x + dice.range(-0.4, 0.4) * width, y, z + depth / 2],
        [podWidth, podHeight, podDepth],
        dice.pick(podKinds),
        { emit, tint }
      )
    } else {
      frame.box(
        [
          x + ((side < 0.75 ? -1 : 1) * width) / 2,
          y,
          z + dice.range(-0.4, 0.4) * depth,
        ],
        [podDepth, podHeight, podWidth],
        dice.pick(podKinds),
        { emit, tint }
      )
    }
  }
}

/* Piers, ledges, service spines, pods, and ducts of a tower nearby. */
function addShaftDetail(
  builder: Builder,
  frame: Frame,
  shaft: Shaft,
  look: ShaftLook
) {
  const { dice } = builder
  const { base, depth, height, width, x, z } = shaft
  const { detail, emit, tint } = look
  const pierWidth = detail > 1 ? 2.2 : 3
  const spine = { emit, tint: tint * 0.9 }

  for (const [sideX, sideZ] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    if (dice.roll() < 0.85) {
      frame.box(
        [x + sideX * (width / 2 - 0.4), base, z + sideZ * (depth / 2 - 0.4)],
        [pierWidth, height + 2, pierWidth],
        facade.plain,
        plain(tint)
      )
    }
  }

  for (
    let y = base + dice.range(18, 34);
    y < base + height - 8;
    y += dice.range(20, 46)
  ) {
    frame.box(
      [x, y, z],
      [width + 2.4, dice.roll() < 0.3 ? 3.2 : 0.9, depth + 2.4],
      dice.roll() < 0.4 ? panels : facade.plain,
      { emit: 0.25, tint }
    )
  }

  frame.box(
    [x + dice.range(-0.3, 0.3) * width, base, z + depth / 2],
    [dice.range(5, 9), height * dice.range(0.7, 1.06), 4],
    panels,
    spine
  )

  if (dice.roll() < 0.7) {
    frame.box(
      [
        x + ((dice.roll() < 0.5 ? -1 : 1) * width) / 2,
        base,
        z + dice.range(-0.3, 0.3) * depth,
      ],
      [4, height * dice.range(0.6, 1.06), dice.range(5, 10)],
      panels,
      spine
    )
  }

  addPods(builder, frame, shaft, look)

  for (let index = 0; index < detail * 2; index += 1) {
    frame.tube(
      [x + dice.range(-0.48, 0.48) * width, base, z + depth / 2 + 0.8],
      dice.range(0.4, 0.9),
      height * dice.range(0.5, 1)
    )
  }
}

/* In the haze one spine and one thick storey give a tower its outline. */
function addHazyDetail(
  { dice }: Builder,
  frame: Frame,
  { base, depth, height, width, x, z }: Shaft,
  { emit, tint }: ShaftLook
) {
  if (dice.roll() >= 0.7) {
    return
  }

  frame.box(
    [x + dice.range(-0.35, 0.35) * width, base, z + depth / 2],
    [dice.range(8, 16), height * 1.05, 6],
    panels,
    { emit, tint }
  )
  frame.box(
    [x, base + height * dice.range(0.3, 0.8), z],
    [width + 7, dice.range(6, 16), depth + 7],
    dice.pick([panels, modules, facade.plain]),
    { emit, tint }
  )
}

/* Where the shafts of a tower end, as shares of its height. */
function shaftEnds({ dice }: Builder, steps: number) {
  if (steps === 1) {
    return [1]
  }

  if (steps === 2) {
    return [dice.range(0.55, 0.8), 1]
  }

  return [dice.range(0.4, 0.55), dice.range(0.68, 0.84), 1]
}

/* A tower of up to three shafts, each smaller than the one below. */
function addTower(
  builder: Builder,
  [x, z]: [x: number, z: number],
  [width, depth, height]: [width: number, depth: number, height: number],
  options: TowerOptions = {}
) {
  const { dice } = builder
  const { detail = 1 } = options
  const layer =
    options.layer ?? dice.pick([windows, bands, ribs, modules, bands, modules])
  const emit = options.emit ?? dice.range(0.6, 1.3)
  const mast = options.mast ?? (dice.roll() < 0.6 ? dice.range(14, 44) : 0)
  const tint = options.tint ?? dice.range(0.75, 1.15)
  const steps = options.steps ?? 1 + Math.floor(dice.roll() * 3)
  const look = { detail, emit, tint }
  const frame = builder.frame(x, z, options.yaw)
  const shaft = { base: 0, depth, height: 0, width, x: 0, z: 0 }
  const ends = shaftEnds(builder, steps)

  for (const [index, end] of ends.entries()) {
    shaft.height = height * end - shaft.base

    const isOtherFacade = index > 0 && dice.roll() < 0.5

    frame.box(
      [shaft.x, shaft.base, shaft.z],
      [shaft.width, shaft.height, shaft.depth],
      isOtherFacade ? dice.pick([windows, bands, ribs, modules]) : layer,
      { emit, isBlocker: detail > 0, tint }
    )

    if (detail === 0) {
      addHazyDetail(builder, frame, shaft, look)
    } else {
      addShaftDetail(builder, frame, shaft, look)
    }

    shaft.base = height * end

    if (index < ends.length - 1) {
      if (detail > 1) {
        addRoof(builder, frame, { ...shaft, y: shaft.base }, 4, 0)
      }

      const nextWidth = shaft.width * dice.range(0.62, 0.86)
      const nextDepth = shaft.depth * dice.range(0.66, 0.9)

      shaft.x += dice.range(-0.5, 0.5) * (shaft.width - nextWidth)
      shaft.z += dice.range(-0.5, 0.2) * (shaft.depth - nextDepth)
      shaft.width = nextWidth
      shaft.depth = nextDepth
    }
  }

  if (detail > 0) {
    addRoof(builder, frame, { ...shaft, y: shaft.base }, detail * 5, mast)
  } else if (mast) {
    const top = shaft.base + mast * 1.4

    frame.tube([shaft.x, shaft.base, shaft.z], 0.8, mast * 1.4, 0.4)
    frame.lamp([shaft.x, top, shaft.z], 1.8, red, 0.1 + dice.roll())
  }

  return frame
}

interface BoardPlace {
  lx: number
  lz: number
  rank: number
  turn: number
  width: number
  y: number
}

/* A billboard on a steel stand, turned away from the tower it stands on. lx and
 * lz are its place on that tower, y is the height of its middle. */
function addBoard(
  builder: Builder,
  tower: Frame,
  { lx, lz, rank, turn, width, y }: BoardPlace
) {
  const steel = plain(0.5)
  const height = (width * 9) / 16
  const low = y - height / 2

  builder.dice.apart(400 + rank, () => {
    const [x, , z] = tower.world([lx, 0, lz])
    const frame = builder.frame(x, z, tower.yaw + turn)

    frame.screen([0, y, 0], { lightRows: 1, rank, width })
    frame.box(
      [0, low - 1.3, -1.5],
      [width + 2.6, height + 2.6, 2.4],
      facade.plain,
      steel
    )

    for (const share of [-0.42, -0.14, 0.14, 0.42]) {
      const post = share * width

      frame.box(
        [post, low - 1, -5.5],
        [0.9, height + 2, 0.9],
        facade.plain,
        steel
      )

      for (const rise of [0.1, 0.5, 0.9]) {
        const strut = low + height * rise

        frame.pipe([post, strut, -2], [post, strut - 4, -11], 0.28, 0.4)
      }
    }

    /* The gantry below, with a rail. */
    frame.box(
      [0, low - 3.4, 1.4],
      [width + 5, 0.45, 3.6],
      facade.plain,
      plain(0.8)
    )
    frame.pipe(
      [-width / 2 - 2.4, low - 2, 3],
      [width / 2 + 2.4, low - 2, 3],
      0.09,
      0.5
    )

    for (
      let post = -width / 2 - 2.4;
      post <= width / 2 + 2.5;
      post += (width + 4.8) / 12
    ) {
      frame.box([post, low - 3.1, 3], [0.16, 1.2, 0.16], facade.plain, steel)
    }

    /* Lights that reach out over the upper edge. */
    for (let arm = -width / 2 + 4; arm < width / 2; arm += (width - 8) / 4) {
      frame.pipe(
        [arm, low + height + 1.4, -0.5],
        [arm, low + height + 2.6, 3.4],
        0.16,
        0.4
      )
      frame.box(
        [arm, low + height + 2.3, 3.6],
        [1.8, 0.5, 0.7],
        facade.plain,
        steel
      )
    }
  })
}

/* The towers of the canyon, placed by hand. Some carry screens. The dice are
 * skipped where a tower lost a piece, which keeps all others as they are. */
export function addCanyon(builder: Builder) {
  const { dice } = builder
  const tower = (
    place: [x: number, z: number],
    size: [width: number, depth: number, height: number],
    options: TowerOptions
  ) => addTower(builder, place, size, options)
  const wallScreen = (width: number, rank: number) => ({
    lightRows: 1,
    rank,
    width,
  })

  const big = tower([-92, -270], [62, 50, 168], {
    detail: 2,
    emit: 1,
    layer: bands,
    mast: 30,
    steps: 1,
  })

  dice.skip(1)
  addBoard(builder, big, {
    lx: -4,
    lz: 37,
    rank: 1,
    turn: 0.24,
    width: 54,
    y: 103,
  })

  const left = tower([-58, -385], [42, 60, 250], {
    detail: 2,
    layer: ribs,
    mast: 0,
    steps: 2,
  })

  left.box([21.5, 64, 2], [3, 30, 48], facade.plain, plain(0.5))

  const [leftX, , leftZ] = left.world([23.3, 0, 2])
  const leftWall = builder.frame(leftX, leftZ, Math.PI / 2)

  leftWall.screen([0, 79, 0], wallScreen(45, 4))
  leftWall.screen([0, 48, 0.2], wallScreen(45, 9))

  const right = tower([56, -350], [46, 56, 210], {
    detail: 2,
    layer: modules,
    steps: 2,
  })
  const [rightX, , rightZ] = right.world([-24.3, 0, 4])
  const rightWall = builder.frame(rightX, rightZ, -Math.PI / 2)

  rightWall.box([0, 52, -0.6], [48, 29, 2], facade.plain, plain(0.5))
  rightWall.screen([0, 66.5, 0.8], wallScreen(45, 6))

  const low = tower([-150, -440], [66, 50, 128], {
    detail: 2,
    layer: windows,
    mast: 34,
    steps: 2,
  })

  low.box([8, 62, 26], [44, 27, 3], facade.plain, plain(0.5))
  low.screen([8, 75.5, 27.8], wallScreen(40, 8))
  tower([34, -610], [60, 50, 320], { layer: bands, steps: 3, yaw: -0.25 })
  dice.skip(1)

  const far = tower([-48, -540], [40, 60, 210], { layer: modules, steps: 2 })
  const [farX, , farZ] = far.world([21.3, 0, 0])
  const farWall = builder.frame(farX, farZ, Math.PI / 2 - 0.2)

  farWall.box([0, 66, -2], [44, 28, 3], facade.plain, plain(0.5))
  farWall.screen([0, 80, 0.4], wallScreen(42, 7))

  const small = tower([-212, -345], [50, 40, 205], {
    detail: 2,
    layer: ribs,
    mast: 20,
    steps: 2,
  })

  dice.skip(1)
  addBoard(builder, small, {
    lx: 4,
    lz: 33,
    rank: 2,
    turn: 0.62,
    width: 42,
    y: 122,
  })

  tower([150, -400], [70, 50, 260], { layer: windows, steps: 2 })
  tower([-140, -235], [34, 36, 72], {
    detail: 2,
    layer: modules,
    mast: 0,
    steps: 2,
  })
  dice.skip(3)
  tower([-196, -230], [40, 40, 84], {
    detail: 2,
    layer: ribs,
    mast: 0,
    steps: 1,
  })
  dice.skip(3)
  tower([-58, -470], [40, 44, 175], { layer: windows })
  tower([52, -440], [40, 60, 285], { layer: ribs })
  tower([46, -520], [34, 50, 190], { layer: windows })
  tower([-118, -420], [44, 44, 226], { layer: bands })
  tower([-262, -430], [70, 50, 180], { layer: modules })
  tower([-330, -330], [70, 50, 150], { layer: bands })
  tower([220, -330], [70, 60, 190], { layer: bands })
  tower([170, -250], [50, 50, 118], { layer: modules })
}

/* Blocks that fade into the haze, some with a sliver of screen. */
function addHazyBlocks(builder: Builder) {
  const { dice } = builder
  let screenCount = 0

  const addBlock = (x: number, z: number, fromAxis: number) => {
    const height =
      dice.range(110, 300) *
      (1 + 0.35 * dice.roll() * dice.roll() * 3) *
      (fromAxis < 130 ? 1.15 : 1)
    const width = dice.range(38, 76)
    const depth = dice.range(36, 60)
    const steps = 1 + Math.floor(dice.roll() * 3)
    const mast = dice.roll() < 0.4 ? dice.range(20, 50) : 0
    const block = addTower(builder, [x, z], [width, depth, height], {
      detail: 0,
      mast,
      steps,
    })

    if (z <= -1250 || dice.roll() >= 0.2) {
      return
    }

    const screenWidth = dice.range(26, 40)
    const y = dice.range(70, Math.max(80, height * 0.5))

    block.box(
      [0, y - screenWidth * 0.31, depth / 2 + 3],
      [screenWidth + 4, screenWidth * 0.62, 6],
      facade.plain,
      plain(0.5)
    )
    block.screen([0, y, depth / 2 + 6.4], {
      lightRows: 0,
      rank: screenCount % 12,
      width: screenWidth,
    })
    screenCount += 1
  }

  for (let row = -640; row > -1750; row -= 112 - row * 0.04) {
    for (let column = -900; column <= 900; column += 92) {
      const x = column + dice.range(-26, 26)
      const z = row + dice.range(-40, 40)
      const fromAxis = Math.abs(x + 8)
      const isOutside = fromAxis < 46 || Math.abs(x) > -z * 0.95 + 60

      if (!isOutside && dice.roll() >= 0.14) {
        addBlock(x, z, fromAxis)
      }
    }
  }
}

/* A structure on the horizon: two slabs tied by bridges. */
function addMegastructure(
  { dice, frame: createFrame }: Builder,
  [x, z]: [x: number, z: number],
  [width, height]: [width: number, height: number],
  yaw: number
) {
  const frame = createFrame(x, z, yaw)

  for (const side of [-1, 1]) {
    const slabX = side * width * 0.36

    frame.box([slabX, 0, 0], [width * 0.28, height, 150], ribs, { tint: 0.8 })
    frame.box([slabX, height, 10], [width * 0.16, height * 0.16, 90], bands)
    frame.tube([slabX, height * 1.16, 0], 2, 90, 0.4)
    frame.lamp([slabX, height * 1.16 + 90, 0], 4, red, 0.1 + dice.roll())
  }

  frame.box([0, height * 0.2, 0], [width * 0.5, height * 0.12, 120], bands)
  frame.box([0, height * 0.56, 0], [width * 0.5, height * 0.14, 130], modules)
  frame.box([0, height * 0.86, 0], [width * 0.5, height * 0.08, 110], bands)
}

export function addSkyline(builder: Builder) {
  addHazyBlocks(builder)
  addMegastructure(builder, [-560, -2050], [520, 560], 0.22)
  addMegastructure(builder, [330, -2300], [620, 760], -0.2)
  addMegastructure(builder, [-1250, -2200], [480, 420], 0.4)
  addMegastructure(builder, [1250, -2100], [560, 600], -0.5)
}
