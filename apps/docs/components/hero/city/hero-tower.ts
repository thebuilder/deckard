import type { Builder, Frame } from "./builder.ts"
import { facade, plain, warm } from "./builder.ts"
import { heroBoard } from "./hero-board.ts"
import { range } from "./math.ts"
import { heroOff, streetLamps } from "./street.ts"
import { addRoof } from "./towers.ts"

/* The tower in the bend of the street. The hero screen covers its lower face. */

const { height, width, x: towerX, y: screenY, yaw, z: towerZ } = heroBoard
const left = -width / 2
const right = width / 2
const screenTop = screenY + height / 2
const screenFoot = screenY - height / 2
const steel = plain(0.55)

function addMasses(builder: Builder, frame: Frame) {
  const { dice } = builder
  const top = screenTop + 5

  frame.box([0, 0, -27], [width + 14, screenFoot - 3, 50], facade.panels, {
    emit: 1.1,
    isBlocker: true,
    tint: 0.9,
  })
  frame.box(
    [0, screenFoot - 3, -28],
    [width + 11, height + 8, 50],
    facade.panels,
    { emit: 0, isBlocker: true, tint: 0.7 }
  )
  frame.box([-16, top, -30], [width - 20, 26, 42], facade.bands, {
    isBlocker: true,
    tint: 0.9,
  })
  frame.box([-31, top + 26, -32], [40, 150, 36], facade.ribs, {
    isBlocker: true,
    tint: 0.9,
  })
  frame.box([-52, top, -24], [9, 130, 14], facade.panels, { tint: 0.8 })
  frame.box([-9, top + 26, -22], [8, 96, 10], facade.panels, { tint: 0.8 })

  for (const pod of range(9)) {
    frame.box(
      [-31 + dice.range(-16, 16), top + 32 + pod * 13, -13],
      [dice.range(8, 16), dice.range(5, 10), dice.range(3, 7)],
      dice.pick([facade.modules, facade.windows, facade.modules])
    )
  }

  for (const ledge of range(6)) {
    frame.box(
      [-31, top + 44 + ledge * 22, -32],
      [43, 1, 39],
      facade.plain,
      plain()
    )
  }

  addRoof(
    builder,
    frame,
    { depth: 38, width: 30, x: 24, y: top + 26, z: -30 },
    9,
    30
  )
}

/* Frame, gantry, and struts of the hero screen. */
function addScreenFrame(frame: Frame) {
  const edge = 1.7
  const across = width + edge * 2

  frame.box([0, screenTop + 0.2, -0.6], [across, edge, 4], facade.plain, steel)
  frame.box(
    [0, screenFoot - edge - 0.2, -0.6],
    [across, edge, 4],
    facade.plain,
    steel
  )

  for (const side of [-1, 1]) {
    frame.box(
      [side * (right + edge / 2 + 0.2), screenFoot - edge, -0.6],
      [edge, height + edge * 2, 4],
      facade.plain,
      steel
    )
  }

  frame.box(
    [0, screenFoot - 4.6, 1.2],
    [width + 8, 0.5, 4],
    facade.plain,
    plain(0.8)
  )

  for (let x = left - 2; x <= right + 2; x += 5.3) {
    frame.box(
      [x, screenFoot - 4.1, 3],
      [0.14, 1.3, 0.14],
      facade.plain,
      plain(0.4)
    )
    frame.pipe([x, screenFoot - 4.6, 2.8], [x, screenFoot - 9, -2], 0.16, 0.4)
  }

  frame.pipe(
    [left - 3, screenFoot - 2.9, 3],
    [right + 3, screenFoot - 2.9, 3],
    0.07,
    0.4
  )

  for (let x = left + 8; x < right; x += 15.8) {
    frame.pipe([x, screenTop + 1.6, 0.5], [x, screenTop + 3.4, 5], 0.14, 0.4)
    frame.box(
      [x, screenTop + 3.2, 5.3],
      [2.2, 0.6, 0.8],
      facade.plain,
      plain(0.5)
    )
  }
}

function addFoot({ city, dice }: Builder, frame: Frame) {
  const { height: lampHeight, off, spacing } = streetLamps

  for (let pod = 0; pod < 14; pod += 1) {
    frame.box(
      [dice.range(-50, 50), dice.range(3, screenFoot - 12), -2],
      [dice.range(5, 14), dice.range(3, 7), dice.range(2, 5)],
      dice.pick([facade.modules, facade.modules, facade.windows]),
      { emit: 1.2 }
    )
  }

  for (let duct = 0; duct < 7; duct += 1) {
    frame.tube(
      [dice.range(-50, 50), 0, -1.2],
      dice.range(0.4, 0.9),
      screenFoot - 5
    )
  }

  dice.skip(2)

  for (let x = -55; x <= 55; x += spacing.hero) {
    frame.tube([x, 0, heroOff - off], 0.1, lampHeight - 0.3, 0.3)
    frame.lamp([x, lampHeight, heroOff - off], 0.7, warm)
  }

  /* Shops at street level, each with a canopy. */
  dice.apart(77, () => {
    for (let x = -50; x < 50; x += 12.4) {
      const shopWidth = dice.range(7, 10.5)
      const shopFacade = dice.pick([
        facade.windows,
        facade.modules,
        facade.bands,
      ])

      frame.box([x, 0, -1], [shopWidth, 4.2, 3.4], shopFacade, {
        emit: dice.range(2.4, 4),
        tint: 0.7,
      })
      frame.box(
        [x, 4.2, 0.2],
        [shopWidth + 1, 0.3, 5.4],
        facade.plain,
        plain(0.7)
      )
    }
  })

  const [ventX, , ventZ] = frame.world([-58, 0, 9])

  city.vents.push({ position: [ventX, 0.5, ventZ], size: 1.2 })
}

export function addHeroTower(builder: Builder) {
  const frame = builder.frame(towerX, towerZ, yaw)

  frame.screen([0, screenY, 0], { lightRows: 3, rank: 0, width })
  addMasses(builder, frame)
  addScreenFrame(frame)
  addFoot(builder, frame)
}
