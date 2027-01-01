import type { Screen } from "./builder.ts"
import { heroBoard } from "./hero-board.ts"
import type { LightPatch } from "./light.ts"
import { patchesPerGrid } from "./light.ts"
import type { Look } from "./look.ts"
import type { Triple } from "./math.ts"
import { range, smoothstep, sum } from "./math.ts"
import type { Slide } from "./slides.ts"
import type { Uniforms } from "./uniforms.ts"

/* A point on a screen, from 0 to 1, with y down. */
export type ScreenPoint = [x: number, y: number]

interface Change {
  /* Seconds on the clock of the scene. */
  at: number
  rush: number
  start: ScreenPoint
}

interface Billboard {
  /* The slide that leaves, and the one that arrives. */
  from: number
  progress: number
  queue: Change[]
  rank: number
  /* The way from where a change starts to the farthest corner. */
  reach: number
  /* Less than 1 makes a change faster. */
  rush: number
  seconds: number
  seed: number
  start: ScreenPoint
  to: number
  wait: number
}

interface BillboardOptions {
  look: Look
  patches: readonly LightPatch[]
  reducedMotion: boolean
  screens: readonly Screen[]
  slides: readonly Slide[]
  uniforms: Uniforms
}

/* Slides are this much wider than high. */
const slideAspect = 16 / 9

/* The other boards start a change at the edge that faces the hero screen. */
const facingEdge: ScreenPoint = [1, 0.5]

/* Changes that may wait for a board. */
const queueLimit = 3

/* Seconds until a slide, and the light of a screen, have faded up. */
const slideFade = 0.8
const lightFade = 1.2

/* The two boards at the left take over from the hero screen one after the
 * other. The rest follow by their distance. */
function waitOf({ middle: [x, y, z], rank }: Screen) {
  const distance = Math.hypot(x - heroBoard.x, y - heroBoard.y, z - heroBoard.z)

  return [0, 1.05, 1.75][rank] ?? 0.5 + distance / 420
}

function createBillboard(
  screen: Screen,
  index: number,
  slideCount: number
): Billboard {
  const slide = (slideCount - (screen.rank % slideCount)) % slideCount

  return {
    from: slide,
    progress: 1,
    queue: [],
    rank: screen.rank,
    reach: 2,
    rush: 1,
    seconds: index === 0 ? 1.5 : 1.1,
    seed: (index * 0.618) % 1,
    start: facingEdge,
    to: slide,
    wait: waitOf(screen),
  }
}

/* How much of a patch of light the arriving slide already covers. */
function arrivedAt(
  { progress, reach, start }: Billboard,
  { row, rows }: LightPatch
) {
  if (progress >= 1) {
    return 1
  }

  const y = (row + 0.5) / rows
  const front = progress * (reach + 0.44)
  const samples = [0.1, 0.3, 0.5, 0.7, 0.9]

  return (
    sum(
      samples.map((x) => {
        const way = Math.hypot((x - start[0]) * slideAspect, y - start[1])

        return smoothstep(0.06, 0.36, front - way)
      })
    ) / samples.length
  )
}

/* The color that a slide gives to a patch. */
function colorFor({ thirds }: Slide, { row, rows }: LightPatch): Triple {
  if (rows > 1) {
    return thirds[row]
  }

  const [top, middle, bottom] = thirds

  return [
    (top[0] + middle[0] + bottom[0]) / 3,
    (top[1] + middle[1] + bottom[1]) / 3,
    (top[2] + middle[2] + bottom[2]) / 3,
  ]
}

/* What every screen shows, how one slide gives way to the next, and the light
 * that this throws on the city. */
export function createBillboards({
  look,
  patches,
  reducedMotion,
  screens,
  slides,
  uniforms,
}: BillboardOptions) {
  const count = slides.length
  const boards = screens.map((screen, index) =>
    createBillboard(screen, index, count)
  )
  /* Read by the instanced geometry of the screens. */
  const shows = new Float32Array(boards.length * 4)
  const waves = new Float32Array(boards.length * 3)
  /* From 0 to 1: how far slides and light that came late have faded up. */
  const slidePower = slides.map(() => 0)
  const gridPower = range(Math.ceil(patches.length / patchesPerGrid)).map(
    () => 0
  )

  /* The light of the first grid is there from the start. */
  gridPower[0] = 1

  /* The next slide. It starts at a point of the hero screen. */
  const change = (clock: number, start: ScreenPoint, rush = 1) => {
    for (const board of boards) {
      if (reducedMotion) {
        board.to = (board.to + 1) % count
        board.from = board.to
      } else if (board.queue.length < queueLimit) {
        board.queue.push({
          at: clock + board.wait * rush,
          rush,
          start: board.rank === 0 ? start : facingEdge,
        })
      }
    }
  }

  const stepBoard = (board: Billboard, clock: number, step: number) => {
    const [next] = board.queue

    if (next && next.at <= clock) {
      const [x, y] = next.start

      board.queue.shift()
      board.from = board.to
      board.to = (board.to + 1) % count
      board.progress = 0
      board.rush = next.rush
      board.start = next.start
      board.reach = Math.hypot(
        Math.max(x, 1 - x) * slideAspect,
        Math.max(y, 1 - y)
      )
    }

    if (board.progress < 1) {
      board.progress = Math.min(
        1,
        board.progress + step / (board.seconds * board.rush)
      )

      if (board.progress === 1) {
        board.from = board.to
      }
    }
  }

  const fadeUp = (step: number, hasAllLight: boolean) => {
    for (const [index, { gain, isReady }] of slides.entries()) {
      if (isReady) {
        slidePower[index] = Math.min(1, slidePower[index] + step / slideFade)
      }

      uniforms.uSlideGain.value[index] = gain * slidePower[index]
    }

    if (hasAllLight) {
      for (const grid of gridPower.keys()) {
        gridPower[grid] = Math.min(1, gridPower[grid] + step / lightFade)
      }
    }
  }

  /* Each patch of light follows the part of the slide that has arrived in front
   * of it. */
  const lightCity = () => {
    for (const [index, patch] of patches.entries()) {
      const board = boards[patch.screen]
      const arrived = arrivedAt(board, patch)
      const leaving = colorFor(slides[board.from], patch)
      const arriving = colorFor(slides[board.to], patch)
      const leavingShare = (1 - arrived) * slidePower[board.from]
      const arrivingShare = arrived * slidePower[board.to]
      const color = leaving.map(
        (value, channel) =>
          value * leavingShare + arriving[channel] * arrivingShare
      )

      /* White slides would flood the street and deep ones leave it dark, so the
       * light they throw is evened out. */
      const power =
        (gridPower[Math.floor(index / patchesPerGrid)] *
          look.screenGain *
          1.25) /
        (0.55 + 1.1 * Math.max(...color))

      uniforms.uLightColor.value[index].fromArray(color).multiplyScalar(power)
    }
  }

  const showHero = () => {
    const [{ from, to }] = boards
    const rows = patches.filter(({ screen }) => screen === 0)
    const arrived =
      sum(rows.map((patch) => arrivedAt(boards[0], patch))) / rows.length
    const brightness =
      slides[from].gain * slidePower[from] * (1 - arrived) +
      slides[to].gain * slidePower[to] * arrived

    uniforms.uHeroShow.value.set(
      from,
      to,
      arrived,
      look.screenGain * brightness
    )
  }

  return {
    change,
    /* Shows what has loaded at full power. */
    settle(hasAllLight: boolean) {
      fadeUp(Number.POSITIVE_INFINITY, hasAllLight)
    },
    shows,
    step(clock: number, step: number, hasAllLight: boolean) {
      fadeUp(step, hasAllLight)

      for (const [index, board] of boards.entries()) {
        stepBoard(board, clock, step)
        shows.set([board.from, board.to, board.progress, board.seed], index * 4)
        waves.set([...board.start, board.reach], index * 3)
      }

      lightCity()
      showHero()
    },
    waves,
  }
}
