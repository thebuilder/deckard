import type {
  PerspectiveCamera,
  RenderTargetOptions,
  ShaderMaterial,
  WebGLRenderer,
} from "three"
import {
  Camera,
  DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  Scene,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
} from "three"
import {
  bloomFragment,
  finalFragment,
  hazeFragment,
  linesFragment,
  screenTriangle,
  softFragment,
  streakFragment,
  wideFragment,
} from "./glsl-passes.ts"
import { clamp } from "./math.ts"
import { nearBlock } from "./near-block.ts"
import type { Keep } from "./trash.ts"
import type { Uniforms } from "./uniforms.ts"
import type { Viewer } from "./viewer.ts"
import type { World } from "./world.ts"

/* The targets grow with the hero. Until then they only have to exist. */
const unsized = 4

const samples = 2

interface PassOptions {
  keep: Keep
  renderer: WebGLRenderer
  uniforms: Uniforms
  world: World
}

interface PictureSize {
  /* CSS pixels. */
  height: number
  /* From the pacer: 0 draws everything. */
  level: number
  /* Device pixels drawn for a CSS pixel. */
  scale: number
  width: number
}

/* Draws one picture: the city as the wet street mirrors it, the city, the light
 * in the haze, the glow of the lens, and all of it joined. */
export function createPasses({ keep, renderer, uniforms, world }: PassOptions) {
  const createTarget = (options: RenderTargetOptions = {}) =>
    keep(
      new WebGLRenderTarget(unsized, unsized, {
        depthBuffer: false,
        type: HalfFloatType,
        ...options,
      })
    )
  const createDepth = () =>
    keep(new DepthTexture(unsized, unsized, UnsignedIntType))
  const mipmaps: RenderTargetOptions = {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  }

  const mainDepth = createDepth()
  const mirrorDepth = createDepth()
  const main = createTarget({
    depthBuffer: true,
    depthTexture: mainDepth,
    samples,
  })
  const mirror = createTarget({
    depthBuffer: true,
    depthTexture: mirrorDepth,
    ...mipmaps,
  })
  const streak = createTarget()
  const haze = createTarget()
  const soft = createTarget()
  const bloom = createTarget(mipmaps)
  const wide = createTarget()

  uniforms.uMain.value = main.texture
  uniforms.uDepth.value = mainDepth
  uniforms.uMirror.value = mirror.texture
  uniforms.uMirrorDepth.value = mirrorDepth
  uniforms.uStreak.value = streak.texture
  uniforms.uHaze.value = haze.texture
  uniforms.uSoft.value = soft.texture
  uniforms.uBloom.value = bloom.texture
  uniforms.uWide.value = wide.texture

  /* Full-screen passes draw one quad. */
  const flat = new Scene()
  const flatCamera = new Camera()
  const sheet = new Mesh(world.quad)

  sheet.frustumCulled = false
  flat.add(sheet)

  const createPass = (fragment: string) =>
    world.createMaterial(screenTriangle, fragment, {
      depthTest: false,
      depthWrite: false,
    })
  const streakPass = createPass(streakFragment)
  const hazePass = createPass(hazeFragment)
  const softPass = createPass(softFragment)
  const bloomPass = createPass(bloomFragment)
  const widePass = createPass(wideFragment)
  const finalPass = createPass(finalFragment)
  const linesPass = createPass(linesFragment)

  const run = (pass: ShaderMaterial, target: WebGLRenderTarget | null) => {
    sheet.material = pass
    renderer.setRenderTarget(target)
    renderer.render(flat, flatCamera)
  }

  const corner = new Vector3()

  /* The street shows only below the horizon and right of the near block, so
   * only that part of the mirror image is drawn. */
  const frameMirror = ({ camera, lens }: Viewer) => {
    const edges = [-51, -95].map(
      (z) => corner.set(nearBlock.x + 0.4, 20, z).project(camera).x
    )
    const left = clamp(Math.min(1, ...edges) * 0.5 + 0.43, 0, 1)
    const top = clamp(lens.y * 0.5 + 0.6, 0, 1)
    const x = Math.floor(left * mirror.width)

    mirror.scissorTest = true
    mirror.scissor.set(
      x,
      0,
      Math.max(1, mirror.width - x),
      Math.ceil(top * mirror.height)
    )
  }

  const drawCity = (
    scene: Scene,
    target: WebGLRenderTarget,
    camera: PerspectiveCamera
  ) => {
    uniforms.uRes.value.set(target.width, target.height)
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene, camera)
  }

  /*
   * What a program writes to decides how it is built, so the target is set
   * first. Otherwise it would be built again at the first picture.
   */
  const prepare = (
    pass: ShaderMaterial,
    scenes: readonly Scene[]
  ): Promise<unknown> => {
    /* compileAsync logs a warning in browsers that cannot report on a compiling
     * program. There the first picture waits. */
    const canReport = renderer.extensions.has("KHR_parallel_shader_compile")
    const compile = (scene: Scene) => {
      if (canReport) {
        return renderer.compileAsync(scene, flatCamera)
      }

      renderer.compile(scene, flatCamera)

      return Promise.resolve(scene)
    }

    sheet.material = pass
    renderer.setRenderTarget(null)

    const last = compile(flat)

    renderer.setRenderTarget(main)

    const others = scenes.map(compile)

    renderer.setRenderTarget(null)

    return Promise.all([last, ...others])
  }

  return {
    /* Shaders compile while the textures are made. */
    compile() {
      const passes = new Scene()

      for (const pass of [
        streakPass,
        hazePass,
        softPass,
        bloomPass,
        widePass,
      ]) {
        passes.add(new Mesh(world.quad, pass))
      }

      return prepare(finalPass, [world.scene, world.casters, passes])
    },
    compileLines: () => prepare(linesPass, [world.outline]),
    draw(viewer: Viewer) {
      const { camera } = viewer

      world.touchLive()
      frameMirror(viewer)
      world.setMirrored(true)
      drawCity(world.scene, mirror, camera)
      run(streakPass, streak)
      world.setMirrored(false)
      drawCity(world.scene, main, camera)
      run(hazePass, haze)
      run(softPass, soft)
      run(bloomPass, bloom)
      run(widePass, wide)
      run(finalPass, null)
    },
    /* The opening scan, which needs no textures and no light. */
    drawLines({ camera }: Viewer) {
      world.touchLive()
      drawCity(world.outline, main, camera)
      run(linesPass, null)
    },
    resize({ height, level, scale, width }: PictureSize) {
      const mainSamples = level > 1 ? 0 : samples
      const pixelsX = Math.max(2, Math.round(width * scale))
      const pixelsY = Math.max(2, Math.round(height * scale))
      const mirrorScale = Math.min(level > 0 ? 0.4 : 0.46, 0.7 / scale)
      const hazeScale = level > 0 ? 3.3 : 2.6
      const [bloomX, bloomY] = width > height ? [512, 288] : [224, 448]

      if (main.samples !== mainSamples) {
        main.samples = mainSamples
        main.dispose()
      }

      renderer.setSize(pixelsX, pixelsY, false)
      main.setSize(pixelsX, pixelsY)
      mirror.setSize(
        Math.ceil(pixelsX * mirrorScale),
        Math.ceil(pixelsY * mirrorScale)
      )
      streak.setSize(
        Math.ceil((pixelsX * mirrorScale) / 2),
        Math.ceil((pixelsY * mirrorScale) / 4)
      )

      for (const target of [haze, soft]) {
        target.setSize(
          Math.ceil(width / hazeScale),
          Math.ceil(height / hazeScale)
        )
      }

      bloom.setSize(bloomX, bloomY)
      wide.setSize(bloomX / 2, bloomY / 2)
      uniforms.uTexel.value.set(0.5 / bloomX, 0.5 / bloomY)
      uniforms.uHazeRes.value.set(haze.width, haze.height)
    },
  }
}
