/*
 * Runs the hero city on the page: loads it behind its still, follows the
 * pointer and the color mode, and stops the loop while the hero is off screen
 * or the tab is hidden.
 */

import type { City, CityPointer } from "./city/scene"

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")

/* A tab that was in the background does not jump ahead when it returns. */
const maxStepSeconds = 0.05

const maxPixelRatio = 2

/* A scene that stands still is drawn this many times after something changed. */
const settleFrames = 30

/* A finger that moved less than this, in pixels, tapped. */
const tapReach = 10
const tapMs = 120

/* The scene waits this long for its still to show before it starts its work. */
const stillMs = 600

/* Around the copy, in pixels, where the pointer counts as reading. */
const readingMargin = 24

const fadeMs = 400

type Mode = "dark" | "light"

function pageMode(): Mode {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light"
}

async function stillShown(root: HTMLElement, mode: Mode) {
  const still = root.querySelector<HTMLImageElement>(
    `[data-mode="${mode}"] img`
  )
  const shown = still?.decode().catch(() => undefined)

  await Promise.race([
    shown,
    new Promise((resolve) => {
      setTimeout(resolve, stillMs)
    }),
  ])
}

async function mount(hero: HTMLElement, mode: Mode, signal: AbortSignal) {
  const root = hero.querySelector<HTMLElement>("[data-hero-city]")
  const copy = hero.querySelector<HTMLElement>("[data-hero-copy]")
  const pause = hero.querySelector<HTMLButtonElement>("[data-hero-pause]")

  if (!(root && copy && pause)) {
    return
  }

  const [{ createCity }] = await Promise.all([
    import("./city/scene"),
    stillShown(root, mode),
  ])

  if (signal.aborted) {
    return
  }

  // Frames left to draw while nothing moves by itself.
  let owed = settleFrames

  const canvas = document.createElement("canvas")

  canvas.className = "hero-city-canvas"
  root.append(canvas)

  let city: City

  try {
    city = await createCity({
      canvas,
      mode,
      reducedMotion: reducedMotion.matches,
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

  const tick = (now: number) => {
    const step = Math.min((now - last) / 1000, maxStepSeconds)
    const isStill = reducedMotion.matches || (isPaused && !pointer.down)

    last = now

    if (!isStill || owed > 0) {
      const taken = reducedMotion.matches ? 0 : step

      owed -= 1
      seconds += taken
      pointer.idle += taken
      city.frame(seconds, taken, pointer, true)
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
  city.frame(0, 0, pointer, true)
  resizes.observe(root)
  resizes.observe(copy)
  views.observe(root)
  pause.hidden = reducedMotion.matches
  root.dataset.live = ""
}

let running: AbortController | null = null
let shownMode: Mode | null = null

function stop() {
  running?.abort()
  running = null
}

function start() {
  const hero = document.querySelector<HTMLElement>("[data-hero]")

  stop()
  shownMode = pageMode()

  if (!hero) {
    return
  }

  running = new AbortController()
  mount(hero, shownMode, running.signal).catch((error: unknown) => {
    // The still is already on the page.
    console.warn("The hero animation did not start.", error)
  })
}

function restart() {
  stop()

  if (document.hidden) {
    document.addEventListener("visibilitychange", start, { once: true })
  } else {
    setTimeout(start, fadeMs)
  }
}

export function installHero() {
  // The client router fires this on the first load and after every swap.
  document.addEventListener("astro:page-load", start)
  document.addEventListener("astro:before-swap", stop)
  reducedMotion.addEventListener("change", start)

  new MutationObserver(() => {
    if (running && pageMode() !== shownMode) {
      start()
    }
  }).observe(document.documentElement, { attributeFilter: ["data-theme"] })
}
