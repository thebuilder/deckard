/*
 * Runs the hero iris on the page: loads it, points the pupil at the pointer,
 * and stops the loop while the hero is off screen or the tab is hidden.
 */

import {
  irisAtlasPath,
  irisReflection,
  irisSlides,
  irisStillSeconds,
  irisThemes,
} from "../../lib/hero-iris"

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")

/* Above this the fill rate buys nothing the eye can see. */
const maxPixels = 1800

/* A tab that was in the background does not jump ahead when it returns. */
const maxStepSeconds = 0.1

/* The share of the distance to its target the pupil covers in a second. */
const gazeSpeed = 3.2

/* Without a pointer to follow for this long, the pupil wanders. */
const idleMs = 4000

async function loadAtlas() {
  const atlas = new Image()

  atlas.src = irisAtlasPath
  await atlas.decode()

  return atlas
}

async function mount(root: HTMLElement, signal: AbortSignal) {
  const canvas = root.querySelector("canvas")

  if (!canvas) {
    return
  }

  const [{ createSlideIris }, atlas] = await Promise.all([
    import("./slide-iris"),
    loadAtlas(),
  ])
  const iris = signal.aborted
    ? null
    : createSlideIris(canvas, atlas, {
        columns: irisThemes.length,
        reflection: irisReflection,
        rows: irisSlides.length,
      })

  if (!iris) {
    return
  }

  let seconds = irisStillSeconds
  let last = 0
  let request = 0
  let isVisible = false
  let movedAt = Number.NEGATIVE_INFINITY
  const gaze = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0 }

  const resize = () => {
    const scale = Math.min(devicePixelRatio, 2)

    iris.resize(
      Math.max(1, Math.min(maxPixels, Math.round(root.clientWidth * scale)))
    )
    iris.render(seconds)
  }

  const tick = (now: number) => {
    const step = Math.min((now - last) / 1000, maxStepSeconds)
    const isIdle = now - movedAt > idleMs
    const drift = seconds - irisStillSeconds
    const x = isIdle ? Math.sin(drift * 0.23) * 0.35 : pointer.x
    const y = isIdle ? Math.sin(drift * 0.31) * 0.3 : pointer.y
    const blend = 1 - Math.exp(-gazeSpeed * step)

    last = now
    seconds += step
    gaze.x += (x - gaze.x) * blend
    gaze.y += (y - gaze.y) * blend
    iris.look(gaze.x, gaze.y)
    iris.render(seconds)
    request = requestAnimationFrame(tick)
  }

  const play = () => {
    cancelAnimationFrame(request)

    if (isVisible && !document.hidden && !signal.aborted) {
      last = performance.now()
      request = requestAnimationFrame(tick)
    }
  }

  const follow = (event: PointerEvent) => {
    const box = root.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) / box.width
    const y = (box.top + box.height / 2 - event.clientY) / box.height
    const reach = Math.max(1, Math.hypot(x, y))

    pointer.x = x / reach
    pointer.y = y / reach
    movedAt = performance.now()
  }

  const resizes = new ResizeObserver(resize)
  const views = new IntersectionObserver(([entry]) => {
    isVisible = entry?.isIntersecting ?? false
    play()
  })

  const halt = () => {
    cancelAnimationFrame(request)
    resizes.disconnect()
    views.disconnect()
    delete root.dataset.live
  }

  signal.addEventListener("abort", () => {
    halt()
    iris.destroy()
  })
  canvas.addEventListener("webglcontextlost", halt, { signal })
  document.addEventListener("visibilitychange", play, { signal })
  window.addEventListener("pointermove", follow, { passive: true, signal })

  resize()
  resizes.observe(root)
  views.observe(root)
  root.dataset.live = ""
}

let running: AbortController | null = null

function stop() {
  running?.abort()
  running = null
}

function start() {
  const root = document.querySelector<HTMLElement>("[data-hero-iris]")

  stop()

  if (!root || reducedMotion.matches) {
    return
  }

  running = new AbortController()
  mount(root, running.signal).catch((error: unknown) => {
    // The still image is already on the page.
    console.warn("The hero animation did not start.", error)
  })
}

export function installHero() {
  // The client router fires this on the first load and after every swap.
  document.addEventListener("astro:page-load", start)
  document.addEventListener("astro:before-swap", stop)
  reducedMotion.addEventListener("change", start)
}
