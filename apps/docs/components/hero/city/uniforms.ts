import type { Texture } from "three"
import { Matrix4, Vector2, Vector3, Vector4 } from "three"
import type { Cover } from "./builder.ts"
import { heroBoard } from "./hero-board.ts"
import type { LightPatch } from "./light.ts"
import { lightVolume } from "./light.ts"
import type { Look } from "./look.ts"
import { range } from "./math.ts"

/* As many patches of light as the shaders take. */
const patchLimit = 10

const slot = (): { value: Texture | null } => ({ value: null })

interface Contents {
  /* Place and heading of every car. */
  cars: Vector4[]
  covers: readonly Cover[]
  look: Look
  patches: readonly LightPatch[]
  slideCount: number
}

/* Every material reads the same uniforms, so one write reaches all shaders. */
export function createUniforms({
  cars,
  covers,
  look,
  patches,
  slideCount,
}: Contents) {
  const { height, width, x, y, yaw, z } = heroBoard

  return {
    /* The viewer, the lamp below, and the picture. uFlip is -1 while the mirror
     * image of the city is drawn. */
    uEye: { value: new Vector3() },
    uFlip: { value: 1 },
    uInverse: { value: new Matrix4() },
    uLamp: { value: look.lampPower },
    uLampDir: { value: new Vector3(0, 0, -1) },
    uLampPos: { value: new Vector3() },
    uRes: { value: new Vector2(1, 1) },
    uTime: { value: 0 },

    /* Light. */
    uKeyMap: slot(),
    uKeyView: { value: new Matrix4() },
    uLightColor: { value: range(patchLimit).map(() => new Vector3()) },
    uLightPos: {
      value: range(patchLimit).map(
        (index) => new Vector3(...(patches[index]?.middle ?? [0, 0, 0]))
      ),
    },
    uSunDir: {
      value: new Vector3(...(look.sun ?? [0, 1, 0])).normalize(),
    },
    uSunMap: slot(),
    uSunView: { value: new Matrix4() },
    uVol0: slot(),
    uVol1: slot(),
    uVol2: slot(),
    uVolMin: { value: new Vector3(...lightVolume.corner) },
    uVolSize: { value: new Vector3(...lightVolume.size) },

    /* The hero screen and the slides. */
    uGain: { value: look.screenGain },
    uHeroHalf: { value: new Vector2(width / 2, height / 2) },
    uHeroN: { value: new Vector3(Math.sin(yaw), 0, Math.cos(yaw)) },
    uHeroPos: { value: new Vector3(x, y, z) },
    uHeroShow: { value: new Vector4() },
    uHeroX: { value: new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)) },
    uSlideGain: { value: range(slideCount).map(() => 0) },
    uSlides: slot(),

    /* Surfaces. */
    uCars: { value: cars },
    uCoverHalf: { value: covers.map(({ half }) => new Vector3(...half)) },
    uCoverPos: { value: covers.map(({ middle }) => new Vector3(...middle)) },
    uNoise: slot(),
    uRoad: slot(),
    uSurface: slot(),
    uWindows: slot(),

    /* Rain. */
    uFall: { value: new Vector3() },
    uStorm: { value: new Vector2(0, 9) },
    uWind: { value: new Vector3(0, -1, 0) },

    /* Passes. */
    uBloom: slot(),
    uDepth: slot(),
    uHaze: slot(),
    uHazeRes: { value: new Vector2() },
    uMain: slot(),
    uMirror: slot(),
    uMirrorDepth: slot(),
    uPage: { value: new Vector3(...look.page) },
    uPause: { value: new Vector2(1, 1) },
    uSettle: { value: 1 },
    uSoft: slot(),
    uStreak: slot(),
    uTexel: { value: new Vector2() },
    uWide: slot(),
  }
}

export type Uniforms = ReturnType<typeof createUniforms>
