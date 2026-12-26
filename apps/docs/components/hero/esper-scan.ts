/*
 * The hero effect: an iris held under a machine's gaze.
 *
 * One fullscreen WGSL fragment pass through vgpu draws three stacked layers:
 * the iris itself, a thin analysis overlay, and the character of the display
 * showing it. The pupil sits behind the headline and is the darkest part of
 * the frame, which is what keeps the copy readable.
 *
 * The eye also answers the pointer: it drifts its gaze, widens the pupil when
 * the pointer comes near it, and trails a second slate crosshair behind the
 * pointer itself. With no pointer it wanders on its own.
 *
 * To retune the look, change the constants at the top of esper-scan.wgsl: the
 * geometry block moves the eye and its rings, the palette block holds both
 * color modes. Everything else reads from those.
 */

import type { Effect, FrameLoopHandle, Gpu, Surface } from "vgpu"
import { effect as createEffect, frame, frameLoop, init, surface } from "vgpu"
import shader from "./esper-scan.wgsl"
import type {
  HeroColorMode,
  HeroEffect,
  HeroEffectContext,
} from "./hero-effect"

/** Cap for the drawing buffer. Above this the fill rate buys nothing here. */
const MAX_DPR = 1.5

/** Clamp on the frame delta, so a backgrounded tab does not jump the clock. */
const MAX_STEP_MS = 100

/**
 * The still frame under reduced motion. The scan bar runs on an 8 second
 * cycle, so 8/3 parks it a third of the way down; the whole seconds ahead of
 * it put the pupil part-way through its dilation.
 */
const STILL_TIME = 24 + 8 / 3

/*
 * Repeated from the geometry block in esper-scan.wgsl, because the pointer
 * maths has to agree with the iris as drawn. Change both together. Height
 * fractions, like the rest of that block.
 */
const CENTER_Y = 0.42
const PUPIL_BASE = 0.225

/** How far the eye centre may drift, as a fraction of canvas height. */
const GAZE_RANGE = 0.025

/** The idle wander runs at this fraction of the gaze range. */
const IDLE_REACH = 0.32

/** Settle times, in seconds, for the critically damped followers. */
const GAZE_SETTLE = 0.42
const TRACK_SETTLE = 1.15
const CURSOR_SETTLE = 0.95
const DILATE_OPEN = 0.45
const DILATE_CLOSE = 1

/** How much wider the pupil goes with the pointer over it. */
const DILATE_GAIN = 0.25

/** No pointer movement for this long and the eye goes back to wandering. */
const IDLE_MS = 4000

function modeValue(mode: HeroColorMode): number {
  return mode === "light" ? 1 : 0
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

interface Damped {
  value: number
  velocity: number
}

function damped(value: number): Damped {
  return { value, velocity: 0 }
}

/*
 * Critically damped approach: it never overshoots, and `settle` is roughly how
 * long it takes to arrive. Driven by the loop's clamped delta, so a resumed
 * loop carries on from where it stopped instead of snapping.
 */
function damp(state: Damped, target: number, dt: number, settle: number): void {
  const omega = 2 / settle
  const x = omega * dt
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = state.value - target
  const step = (state.velocity + omega * change) * dt

  state.velocity = (state.velocity - omega * step) * decay
  state.value = target + (change + step) * decay
}

function bufferSize(canvas: HTMLCanvasElement): [number, number] {
  const dpr = Math.min(globalThis.devicePixelRatio || 1, MAX_DPR)
  const width = Math.max(1, Math.round(canvas.clientWidth * dpr))
  const height = Math.max(1, Math.round(canvas.clientHeight * dpr))
  return [width, height]
}

interface Runtime {
  gpu: Gpu
  scan: Effect
  surf: Surface
}

async function createRuntime(canvas: HTMLCanvasElement): Promise<Runtime> {
  const gpu = await init()
  const surf = surface(gpu, canvas, { autoResize: false, dpr: [1, MAX_DPR] })
  surf.resize(bufferSize(canvas))

  const scan = createEffect(gpu, shader, {
    label: "hero/esper-scan",
    set: {
      params: {
        cursor: [0, 0],
        dilate: 1,
        gaze: [0, 0],
        mode: 0,
        motion: 1,
        resolution: surf.size,
        time: 0,
        track: 0,
      },
    },
  })

  return { gpu, scan, surf }
}

function mountEffect(context: HeroEffectContext) {
  const { canvas, mode, reducedMotion } = context

  return createRuntime(canvas).then(({ gpu, scan, surf }) => {
    let time = reducedMotion ? STILL_TIME : 0
    let last = 0
    let loop: FrameLoopHandle | null = null
    let paused = reducedMotion
    let dead = false

    scan.set({
      params: { mode: modeValue(mode), motion: reducedMotion ? 0 : 1 },
    })

    const unsubscribe = surf.onResize(({ width, height }) => {
      scan.set({ params: { resolution: [width, height] } })
    })

    /* Pointer state. The handlers below only write these three; the loop is
     * the one thing that reads them and moves the followers. */
    let pointerX = 0
    let pointerY = 0
    let pointerLive = false
    let movedAt = 0

    const gazeX = damped(0)
    const gazeY = damped(0)
    const cursorX = damped(0)
    const cursorY = damped(0)
    const track = damped(0)
    const dilate = damped(1)

    /*
     * One step of the pointer response. The eye aims at the pointer while it
     * is being followed and at a slow Lissajous wander when it is not, and
     * `track` crossfades between the two over about a second.
     */
    const follow = (dt: number) => {
      const engaged = pointerLive && performance.now() - movedAt < IDLE_MS

      damp(track, engaged ? 1 : 0, dt, TRACK_SETTLE)

      const idleX = Math.sin(time * 0.23) * GAZE_RANGE * IDLE_REACH
      const idleY = Math.sin(time * 0.31 + 1.1) * GAZE_RANGE * IDLE_REACH
      const aimX = clamp(pointerX, -1, 1) * GAZE_RANGE
      const aimY = clamp(pointerY / 0.55, -1, 1) * GAZE_RANGE
      const blend = track.value

      damp(gazeX, idleX + (aimX - idleX) * blend, dt, GAZE_SETTLE)
      damp(gazeY, idleY + (aimY - idleY) * blend, dt, GAZE_SETTLE)

      /* The cursor parks on the eye centre as the tracking fades, so it has
       * somewhere to be while it is invisible. */
      damp(
        cursorX,
        gazeX.value + (pointerX - gazeX.value) * blend,
        dt,
        CURSOR_SETTLE
      )
      damp(
        cursorY,
        gazeY.value + (pointerY - gazeY.value) * blend,
        dt,
        CURSOR_SETTLE
      )

      const dx = pointerX - gazeX.value
      const dy = pointerY - gazeY.value
      const near = clamp(1 - Math.hypot(dx, dy) / (PUPIL_BASE * 1.8), 0, 1)
      const wide = 1 + DILATE_GAIN * near * near * (3 - 2 * near) * blend

      damp(dilate, wide, dt, wide > dilate.value ? DILATE_OPEN : DILATE_CLOSE)
    }

    const write = () => {
      scan.set({
        params: {
          cursor: [cursorX.value, cursorY.value],
          dilate: dilate.value,
          gaze: [gazeX.value, gazeY.value],
          time,
          track: track.value,
        },
      })
    }

    const render = () => {
      if (dead) {
        return
      }

      write()
      frame(gpu, (f) => f.pass(surf, scan))
    }

    const startLoop = () => {
      if (dead || loop !== null) {
        return
      }

      last = performance.now()

      loop = frameLoop(gpu, (f) => {
        const now = performance.now()
        const dt = Math.min(now - last, MAX_STEP_MS) / 1000
        time += dt
        last = now
        follow(dt)
        write()
        f.pass(surf, scan)
      })
    }

    const stopLoop = () => {
      loop?.stop()
      loop = null
    }

    /* The canvas clears when its buffer changes, so a paused hero repaints
     * itself rather than going blank behind the copy. */
    const observer = new ResizeObserver(() => {
      if (dead) {
        return
      }

      surf.resize(bufferSize(canvas))

      if (paused) {
        render()
      }
    })

    /*
     * The listeners go on the window, not the canvas: the hero copy and its
     * buttons sit over the canvas and would swallow the events. A still frame
     * tracks nothing, so under reduced motion none of this is wired up.
     */
    const readPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()

      if (rect.width <= 0 || rect.height <= 0) {
        return
      }

      const aspect = rect.width / rect.height

      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * aspect
      pointerY = (event.clientY - rect.top) / rect.height - CENTER_Y
      pointerLive = true
      movedAt = performance.now()
    }

    const dropPointer = () => {
      pointerLive = false
    }

    /* A touch that ends leaves nothing behind to follow. */
    const endTouch = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        pointerLive = false
      }
    }

    const listening = !reducedMotion

    if (listening) {
      window.addEventListener("pointermove", readPointer, { passive: true })
      window.addEventListener("pointerdown", readPointer, { passive: true })
      window.addEventListener("pointerleave", dropPointer)
      window.addEventListener("pointerup", endTouch, { passive: true })
      window.addEventListener("pointercancel", endTouch, { passive: true })
    }

    const unlisten = () => {
      if (!listening) {
        return
      }

      window.removeEventListener("pointermove", readPointer)
      window.removeEventListener("pointerdown", readPointer)
      window.removeEventListener("pointerleave", dropPointer)
      window.removeEventListener("pointerup", endTouch)
      window.removeEventListener("pointercancel", endTouch)
    }

    observer.observe(canvas)
    render()

    if (!reducedMotion) {
      startLoop()
    }

    return {
      destroy() {
        if (dead) {
          return
        }

        dead = true
        unlisten()
        observer.disconnect()
        unsubscribe()
        stopLoop()
        gpu.dispose()
      },
      setMode(next: HeroColorMode) {
        if (dead) {
          return
        }

        scan.set({ params: { mode: modeValue(next) } })

        if (paused) {
          render()
        }
      },
      setPaused(next: boolean) {
        if (dead || next === paused) {
          return
        }

        paused = next

        if (next) {
          stopLoop()
        } else {
          startLoop()
        }
      },
    }
  })
}

export const effect: HeroEffect = {
  mount: mountEffect,
  supported() {
    return typeof navigator !== "undefined" && "gpu" in navigator
  },
}
