/*
 * Runs the hero city on the page: loads it, follows the pointer and the color
 * mode, and stops the loop while the hero is off screen or the tab is hidden.
 *
 * A list beside the copy ticks off what has loaded. As soon as the scene's code
 * is there a scan draws the city in lines, and when the rest has loaded a second
 * one fills them in. Readers who asked for less motion get a still instead, and so
 * does everyone whose browser cannot run the scene.
 */

import { citySlides } from "../../lib/hero-city"
import type { City, CityPointer, CityStep } from "./city/scene"
import { startOpeningSlides } from "./city/slide-files"

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")

/* A tab that was in the background does not jump ahead when it returns. */
const maxStepSeconds = 0.05

const maxPixelRatio = 2

const touchScreen = matchMedia("(pointer: coarse)")

/* A paused scene is drawn this many times after something changed. */
const settleFrames = 30

/* A finger that moved less than this, in pixels, tapped. */
const tapReach = 10
const tapMs = 120

/* Around the copy, in pixels, where the pointer counts as reading. */
const readingMargin = 24

/* The scan that draws the city in lines, and the one that fills them in, which
 * starts when the first has come this far. */
const linesSeconds = 1.2
const fillSeconds = 1.4
const fillFrom = 0.5

/* After the graphics context is lost. */
const restartMs = 300

/* Without a graphics card the browser draws the city itself and the whole page
 * waits for it. This many slow frames in a row, in seconds each, and the page
 * goes back to the still. */
const slowFrames = 5
const slowSeconds = 0.3

type Mode = "dark" | "light"

function pageMode(): Mode {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light"
}

async function mount(hero: HTMLElement, mode: Mode, signal: AbortSignal) {
  const root = hero.querySelector<HTMLElement>("[data-hero-city]")
  const copy = hero.querySelector<HTMLElement>("[data-hero-copy]")
  const pause = hero.querySelector<HTMLButtonElement>("[data-hero-pause]")

  if (!(root && copy && pause)) {
    return
  }

  const boot = hero.querySelector<HTMLElement>("[data-hero-boot]")
  const tickOff = (step: CityStep | "code" | "street") => {
    boot?.querySelector(`[data-step="${step}"]`)?.setAttribute("data-done", "")
  }

  startOpeningSlides(citySlides(mode))

  const { createCity } = await import("./city/scene")

  if (signal.aborted) {
    return
  }

  tickOff("code")

  // Frames left to draw while nothing moves by itself.
  let owed = settleFrames
  let slow = 0

  const canvas = document.createElement("canvas")

  canvas.className = "hero-city-canvas"
  root.append(canvas)

  let city: City

  try {
    city = await createCity({
      canvas,
      mode,
      onStep: (step) => {
        if (!signal.aborted) {
          tickOff(step)
        }
      },
      wake: () => {
        owed = settleFrames
      },
    })
  } catch (error) {
    canvas.remove()
    throw error
  }

  if (signal.aborted) {
    city.dispose()
    canvas.remove()
    return
  }

  tickOff("street")

  const pointer: CityPointer = {
    down: false,
    drag: 0,
    hold: false,
    idle: Number.POSITIVE_INFINITY,
    inside: false,
    touch: false,
    x: 0,
    y: 0,
  }

  let seconds = 0
  let last = 0
  let lines = 0
  let solid = 0
  let isReady = false
  let request = 0
  let isVisible = true
  let isPaused = pause.getAttribute("aria-pressed") === "true"
  let isReading = false
  let finger: { id: number; x: number; y: number } | null = null

  const hold = () => {
    pointer.hold = isPaused || isReading
  }

  const resize = () => {
    const box = root.getBoundingClientRect()
    const text = copy.getBoundingClientRect()

    owed = settleFrames
    city.resize({
      copy: {
        bottom: text.bottom - box.top,
        right: text.right - box.left,
        top: text.top - box.top,
      },
      height: box.height,
      ratio: Math.min(devicePixelRatio, maxPixelRatio),
      width: box.width,
    })
  }

  const scan = (step: number) => {
    lines = isPaused ? 1 : Math.min(1, lines + step / linesSeconds)

    if (isReady && lines >= fillFrom) {
      solid = isPaused ? 1 : Math.min(1, solid + step / fillSeconds)
    }

    city.arrive(lines, solid)
  }

  const tick = (now: number) => {
    const passed = (now - last) / 1000
    const step = Math.min(passed, maxStepSeconds)
    const isStill = isPaused && !pointer.down

    last = now
    slow = isReady && passed > slowSeconds ? slow + 1 : 0

    if (slow >= slowFrames) {
      giveUp()
      return
    }

    if (solid < 1) {
      scan(step)
    }

    if (!isStill || owed > 0) {
      owed -= 1
      seconds += step
      pointer.idle += step
      city.frame(seconds, step, pointer, true)
    }

    request = requestAnimationFrame(tick)
  }

  const play = () => {
    cancelAnimationFrame(request)

    if (isVisible && !document.hidden) {
      last = performance.now()
      request = requestAnimationFrame(tick)
    }
  }

  const press = () => {
    pointer.down = true
    owed = settleFrames
    city.press(pointer)
  }

  const release = () => {
    if (pointer.down) {
      pointer.down = false
      owed = settleFrames
      city.release(pointer)
    }
  }

  const follow = (event: PointerEvent) => {
    const box = root.getBoundingClientRect()

    pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1
    pointer.y = 1 - ((event.clientY - box.top) / box.height) * 2
    pointer.inside = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1
    pointer.idle = 0
    pointer.touch = event.pointerType === "touch"

    if (finger?.id === event.pointerId) {
      pointer.drag = (event.clientX - finger.x) / box.width
    }

    owed = settleFrames
  }

  const handleMove = (event: PointerEvent) => {
    const text = copy.getBoundingClientRect()

    follow(event)

    // A finger leaves no trace when it lifts, so scrolling over the copy does
    // not count as reading it.
    isReading =
      event.pointerType !== "touch" &&
      event.clientX >= text.left - readingMargin &&
      event.clientX <= text.right + readingMargin &&
      event.clientY >= text.top - readingMargin &&
      event.clientY <= text.bottom + readingMargin
    hold()
  }

  // A finger that scrolls the page is not a press, so touch counts when it
  // lifts where it went down.
  const handleDown = (event: PointerEvent) => {
    follow(event)

    if (event.pointerType === "touch") {
      finger = { id: event.pointerId, x: event.clientX, y: event.clientY }
    } else {
      press()
    }
  }

  const handleUp = (event: PointerEvent) => {
    if (finger?.id !== event.pointerId) {
      release()
      return
    }

    const moved = Math.hypot(event.clientX - finger.x, event.clientY - finger.y)

    finger = null
    pointer.drag = 0

    if (moved < tapReach) {
      press()
      setTimeout(release, tapMs)
    }
  }

  const handleCancel = () => {
    finger = null
    pointer.drag = 0
    release()
  }

  const handlePause = () => {
    isPaused = !isPaused
    pause.setAttribute("aria-pressed", String(isPaused))
    hold()
  }

  const resizes = new ResizeObserver(resize)
  const views = new IntersectionObserver(([entry]) => {
    isVisible = entry?.isIntersecting ?? false
    play()
  })

  signal.addEventListener("abort", () => {
    cancelAnimationFrame(request)
    resizes.disconnect()
    views.disconnect()
    delete root.dataset.live
    pause.hidden = true
    canvas.remove()
    city.dispose()
  })

  canvas.addEventListener("pointerdown", handleDown, { signal })
  // A phone can drop the graphics context while the tab is in the background.
  canvas.addEventListener("webglcontextlost", restart, { signal })
  document.addEventListener("visibilitychange", play, { signal })
  window.addEventListener("pointermove", handleMove, { passive: true, signal })
  window.addEventListener("pointerup", handleUp, { signal })
  window.addEventListener("pointercancel", handleCancel, { signal })
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointer.inside = false
    },
    { signal }
  )
  pause.addEventListener("click", handlePause, { signal })

  hold()
  resize()
  city.arrive(0, 0)
  city.frame(0, 0, pointer, true)
  resizes.observe(root)
  resizes.observe(copy)
  views.observe(root)
  pause.hidden = false
  root.dataset.live = ""

  await city.ready

  if (!signal.aborted) {
    isReady = true
    owed = settleFrames
    boot?.setAttribute("data-over", "")
  }
}

let heldHero: HTMLElement | null = null
let heldWidth = 0

/* A phone browser inside another app resizes the page when its bars slide away,
 * and the viewport units follow. The hero keeps the height it started with until
 * the width changes, as it does when the phone turns. */
function holdHeight() {
  const hero = document.querySelector<HTMLElement>("[data-hero]")

  if (hero === heldHero && innerWidth === heldWidth) {
    return
  }

  heldHero = hero
  heldWidth = innerWidth

  if (hero && touchScreen.matches) {
    hero.style.minHeight = ""
    hero.style.minHeight = getComputedStyle(hero).minHeight
  }
}

let running: AbortController | null = null
let shownHero: HTMLElement | null = null
let shownMode: Mode | null = null

/* Shows the still, until the hero is on a new page. */
function giveUp() {
  running?.abort()
  running = null

  if (shownHero) {
    shownHero.dataset.still = ""
  }
}

function stop() {
  running?.abort()
  running = null
  shownHero = null
}

function start() {
  const hero = document.querySelector<HTMLElement>("[data-hero]")

  stop()
  shownMode = pageMode()

  if (!hero) {
    return
  }

  shownHero = hero

  for (const mark of ["data-done", "data-over"]) {
    for (const marked of hero.querySelectorAll(`[${mark}]`)) {
      marked.removeAttribute(mark)
    }
  }

  /* The styles show the still. */
  if (reducedMotion.matches) {
    return
  }

  running = new AbortController()

  const { signal } = running

  mount(hero, shownMode, signal).catch((error: unknown) => {
    if (!signal.aborted) {
      console.warn("The hero animation did not start.", error)
      giveUp()
    }
  })
}

function restart() {
  stop()

  if (document.hidden) {
    document.addEventListener("visibilitychange", start, { once: true })
  } else {
    setTimeout(start, restartMs)
  }
}

export function installHero() {
  holdHeight()
  window.addEventListener("resize", holdHeight)
  start()

  // The client router fires this after every swap, and on the first load once
  // the whole page is there, which is too late to start.
  document.addEventListener("astro:page-load", () => {
    holdHeight()

    if (document.querySelector("[data-hero]") !== shownHero) {
      start()
    }
  })
  document.addEventListener("astro:before-swap", stop)
  reducedMotion.addEventListener("change", start)

  new MutationObserver(() => {
    if (running && pageMode() !== shownMode) {
      start()
    }
  }).observe(document.documentElement, { attributeFilter: ["data-theme"] })
}
