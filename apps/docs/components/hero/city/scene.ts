import { NoToneMapping, Vector3, WebGLRenderer } from "three"
import { citySlides } from "../../../lib/hero-city.ts"
import type { ScreenPoint } from "./billboards.ts"
import { createBillboards } from "./billboards.ts"
import { buildCity } from "./city.ts"
import { createFacades } from "./facades.ts"
import type { HeroSize } from "./framing.ts"
import { heroBoard } from "./hero-board.ts"
import { createLightPatches } from "./light.ts"
import { createLightVolumes } from "./light-volumes.ts"
import { looks } from "./look.ts"
import { clamp, range } from "./math.ts"
import { createNoise, createRoad } from "./noise.ts"
import { createPacer } from "./pacer.ts"
import { createPasses } from "./passes.ts"
import { drawShadows } from "./shadows.ts"
import { breathe } from "./slices.ts"
import { openingSlides } from "./slide-files.ts"
import { createSlides } from "./slides.ts"
import { createTraffic } from "./traffic.ts"
import { createTrash } from "./trash.ts"
import { createUniforms } from "./uniforms.ts"
import type { CityPointer, CityView } from "./viewer.ts"
import { createViewer } from "./viewer.ts"
import { createWorld } from "./world.ts"

/*
 * The hero of the landing page: a wet city street with slides on its
 * billboards. Left alone, the deck moves on by itself. A press brings the next
 * slide, which spreads over the hero screen from where the press was.
 */

/* What the load goes through, in this order. */
export type CityStep = "facades" | "light" | "shaders" | "slides"

interface CityOptions {
  canvas: HTMLCanvasElement
  mode: "dark" | "light"
  /* Called when a part of the load is done. */
  onStep?: (step: CityStep) => void
  /* The URLs of the slides, in place of the ones in hero-city.ts. */
  slides?: readonly string[]
  /* Where a picture other than the page's own is taken from. */
  view?: CityView
  /* Called when a paused scene has something new to show. */
  wake: () => void
}

export interface City {
  /* How far the opening scans are, from 0 to 1: the one that draws the city in
   * lines, and the one that fills it in, which has to wait for ready. */
  arrive: (lines: number, solid: number) => void
  dispose: () => void
  /* draw can be false to let time pass without a picture, and "now" to have one
   * whatever the pace is. */
  frame: (
    seconds: number,
    step: number,
    pointer: CityPointer,
    draw: boolean | "now"
  ) => void
  press: (pointer: CityPointer) => void
  /* Until then there are only lines to draw. */
  ready: Promise<void>
  release: (pointer: CityPointer) => void
  resize: (size: HeroSize) => void
}

/* With a mouse the deck moves on a few times, and then the traffic and the rain
 * carry on by themselves. On touch screens nothing hovers, so there the deck
 * starts sooner and goes on until it is paused. Seconds. */
const mouseDeck = { every: 11, first: 11, idle: 3, times: 5 }
const touchDeck = {
  every: 6.5,
  first: 3,
  idle: 1.5,
  times: Number.POSITIVE_INFINITY,
}

/* Sharpness: device pixels for a CSS pixel at most, and pixels in all. */
const ratioLimit = { large: 1.5, small: 2 }
const pixelLimit = 3e6

/* Touch screens run on a battery, and get half the pictures a second while
 * nobody touches them. */
const fullPace = 1 / 60
const restPace = 1 / 30

/* A held page draws only for a moment after a press, so its slides change in
 * this share of the time. */
const heldRush = 0.17

const resting: CityPointer = {
  down: false,
  drag: 0,
  hold: true,
  idle: Number.POSITIVE_INFINITY,
  inside: false,
  touch: false,
  x: 0,
  y: 0,
}

/* Comes back as soon as the city can be drawn in lines, and loads the rest
 * while the page shows them. */
export async function createCity({
  canvas,
  mode,
  onStep,
  slides: sources = citySlides(mode),
  view,
  wake,
}: CityOptions): Promise<City> {
  const look = looks[mode]
  const isSmall = Math.min(innerWidth, innerHeight) < 560
  const isTouchScreen = matchMedia("(pointer: coarse)").matches
  const deck = isTouchScreen ? touchDeck : mouseDeck
  const { empty, keep } = createTrash()
  const renderer = new WebGLRenderer({
    antialias: false,
    canvas,
    depth: false,
    powerPreference: "high-performance",
  })

  renderer.autoClear = false
  renderer.toneMapping = NoToneMapping

  const count = sources.length
  const early = openingSlides(count)
  const late = range(count).filter((index) => !early.includes(index))
  const slides = createSlides(sources, isSmall ? 768 : 1024, look.slideLift)
  const firstSlides = slides.fetch(early)

  for (const { bitmap } of firstSlides) {
    /* fill() reports an error when it gets there. */
    bitmap.catch(() => undefined)
  }

  const city = buildCity()
  const patches = createLightPatches(city.screens)
  const traffic = createTraffic()
  const uniforms = createUniforms({
    cars: traffic.street.light,
    covers: city.covers,
    look,
    patches,
    slideCount: count,
  })
  const volumes = createLightVolumes(patches, city.blockers, uniforms, keep)
  const billboards = createBillboards({
    look,
    patches,
    screens: city.screens,
    slides: slides.slides,
    uniforms,
  })
  const world = createWorld({
    billboards,
    city,
    dropCount: isSmall ? 2200 : 4200,
    keep,
    look,
    slideCount: count,
    traffic,
    uniforms,
  })
  const passes = createPasses({ keep, renderer, uniforms, world })
  const viewer = createViewer({
    blockers: city.blockers,
    isTouchScreen,
    look,
    uniforms,
    view,
  })

  uniforms.uSlides.value = keep(slides.texture)

  let size: HeroSize = {
    copy: { bottom: 1, right: 1, top: 0 },
    height: 1,
    ratio: 1,
    width: 1,
  }
  let level = 0
  let clock = 0
  let lastChange = 0
  let autoChanges = 0
  /* Seconds since the last picture, on the clock of the scene. */
  let owed = 0
  let drawnAt = 0
  let isGone = false
  let isReady = false
  let hasAllLight = false

  const applySize = () => {
    const { height, ratio, width } = size
    const area = width * height
    const sharpness = Math.min(
      ratio,
      isSmall ? ratioLimit.small : ratioLimit.large,
      Math.sqrt(Math.max(pixelLimit, area) / area)
    )

    passes.resize({
      height,
      level,
      scale: sharpness * 0.92 ** Math.max(0, level - 2),
      width,
    })
  }

  const pacer = createPacer((next) => {
    level = next
    applySize()
  })

  const change = (start: ScreenPoint, rush = 1) => {
    lastChange = clock
    billboards.change(clock, start, rush)
  }

  const stepDeck = ({ hold, idle }: CityPointer) => {
    const wait = autoChanges > 0 ? deck.every : deck.first
    const isDue =
      isReady &&
      !hold &&
      autoChanges < deck.times &&
      idle > deck.idle &&
      clock - lastChange > wait &&
      slides.slides.every((slide) => slide.isReady)

    if (!isDue) {
      return
    }

    autoChanges += 1
    /* On touch screens each slide starts somewhere else. */
    change(
      isTouchScreen
        ? [(autoChanges * 0.618) % 1, 0.15 + ((autoChanges * 0.755) % 0.7)]
        : [1, 0.5]
    )
  }

  const stepRain = (step: number) => {
    const gust =
      0.5 + 0.5 * Math.sin(clock * 0.31) * Math.sin(clock * 0.13 + 1.2)
    const slant = 0.1 + 0.26 * gust
    const fall = uniforms.uFall.value

    uniforms.uWind.value.set(slant, -1, 0.05)
    fall.x += slant * 30 * step
    fall.y -= 30 * step
    fall.z += 1.5 * step
  }

  const updateTraffic = () => {
    traffic.update(clock, uniforms.uEye.value, look.beams)
  }

  const draw = (step: number, isFullPace: boolean) => {
    if (!isReady) {
      owed = 0
      passes.drawLines(viewer)
      return
    }

    uniforms.uTime.value = clock % 4000
    passes.draw(viewer)

    /* The page shortens long steps, so the pace is taken from the real time. */
    const now = performance.now()
    const taken = (now - drawnAt) / 1000

    drawnAt = now
    owed = 0

    if (step > 0 && taken < 0.5 && isFullPace !== isTouchScreen) {
      pacer.step(taken, isTouchScreen ? restPace : fullPace)
    }
  }

  const ray = new Vector3()
  const hit = new Vector3()

  /* The point of the hero screen that is pressed, or the one nearest to it. */
  const pressedPoint = (pointer: CityPointer): ScreenPoint => {
    const middle = uniforms.uHeroPos.value
    const outward = uniforms.uHeroN.value
    const across = uniforms.uHeroX.value
    const eye = uniforms.uEye.value

    viewer.towards(pointer, ray)

    const distance =
      hit.subVectors(middle, eye).dot(outward) /
      Math.min(ray.dot(outward), -0.05)

    hit.copy(ray).multiplyScalar(distance).add(eye).sub(middle)

    return [
      clamp(0.5 + hit.dot(across) / heroBoard.width, 0, 1),
      clamp(0.5 - hit.y / heroBoard.height, 0, 1),
    ]
  }

  /* The rest of the slides and of the light. */
  const finish = async () => {
    await slides.fill(slides.fetch(late))

    if (isGone) {
      return
    }

    await volumes.bakeRest()

    if (isGone) {
      return
    }

    hasAllLight = true

    wake()
  }

  const outlined = passes.compileLines()
  /* After the few shaders of the lines, which the page waits for. */
  const compiled = outlined.then(() => (isGone ? undefined : passes.compile()))

  /* load() reports an error when it gets there. */
  compiled.catch(() => undefined)

  const steps: [CityStep, () => Promise<void>][] = [
    [
      "light",
      async () => {
        uniforms.uNoise.value = keep(createNoise())
        await breathe()
        uniforms.uRoad.value = keep(createRoad())
        await volumes.bakeFirst()
      },
    ],
    [
      "facades",
      async () => {
        const facades = await createFacades(isSmall ? 512 : 1024)

        uniforms.uSurface.value = keep(facades.surface)
        uniforms.uWindows.value = keep(facades.light)
      },
    ],
    [
      "slides",
      async () => {
        await slides.fill(firstSlides)
        billboards.settle(false)
      },
    ],
    [
      "shaders",
      async () => {
        await compiled

        if (!isGone) {
          drawShadows({
            casters: world.casters,
            keep,
            look,
            renderer,
            size: isSmall ? 1024 : 2048,
            uniforms,
          })
        }
      },
    ],
  ]

  const free = () => {
    empty()
    renderer.dispose()

    if (!renderer.getContext().isContextLost()) {
      renderer.forceContextLoss()
    }
  }

  /* three.js looks at the materials until the last shader has compiled, so they
   * are kept until then. */
  const dispose = () => {
    isGone = true
    compiled.then(free, free)
  }

  const load = async () => {
    for (const [step, run] of steps) {
      if (isGone) {
        return
      }

      // biome-ignore lint/performance/noAwaitInLoops: one step at a time, and each in slices
      await run()
      onStep?.(step)
    }

    if (isGone) {
      return
    }

    isReady = true
    lastChange = clock

    /* The small boards, and the light they cast, fade up after the first
     * picture. A slide that does not load leaves its board dark. */
    finish().catch(() => undefined)
  }

  const ready = load()

  /* The caller handles it too, once it has the city. */
  ready.catch(() => undefined)

  try {
    await outlined
  } catch (error) {
    dispose()
    throw error
  }

  return {
    arrive(lines, solid) {
      uniforms.uArrival.value.set(lines, solid)
    },
    dispose,
    frame(_seconds, step, pointer, isDrawn) {
      clock += step
      owed += step
      stepDeck(pointer)

      if (isReady) {
        billboards.step(clock, step, hasAllLight)
      }

      viewer.step(clock, step, pointer)
      stepRain(step)
      updateTraffic()

      const isFullPace =
        !isTouchScreen ||
        uniforms.uArrival.value.y < 1 ||
        viewer.isTurning(pointer)
      const isEarly = !isFullPace && step > 0 && owed < restPace - 0.005

      if (isDrawn === "now" || (isDrawn && !isEarly)) {
        draw(step, isFullPace)
      }
    },
    press(pointer) {
      if (!isReady) {
        return
      }

      change(pressedPoint(pointer), pointer.hold ? heldRush : 1)

      if (isTouchScreen) {
        autoChanges = Math.max(autoChanges, 1)
      }
    },
    ready,
    release() {
      /* The next slide is already on its way. */
    },
    resize(next) {
      const framing = viewer.resize(next)

      size = next
      pacer.restart()
      applySize()

      /* On upright screens it rains harder below the copy. */
      uniforms.uStorm.value.set(
        framing.isUpright ? 1 : 0,
        framing.isUpright ? framing.screenTop : 9
      )

      if (clock === 0) {
        viewer.step(0, 0, resting)
        viewer.aimLamp()
        updateTraffic()
      }
    },
  }
}

export type { CityPointer } from "./viewer.ts"
