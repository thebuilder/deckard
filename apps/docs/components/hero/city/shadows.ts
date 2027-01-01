import type { Matrix4, Scene, Texture, WebGLRenderer } from "three"
import {
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  OrthographicCamera,
  PerspectiveCamera,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
} from "three"
import type { Look } from "./look.ts"
import type { Keep } from "./trash.ts"
import type { Uniforms } from "./uniforms.ts"

interface ShadowOptions {
  casters: Scene
  keep: Keep
  look: Look
  renderer: WebGLRenderer
  /* Pixels of the fine map, from side to side. */
  size: number
  uniforms: Uniforms
}

const canyonMapSize = 2048

/*
 * Nothing that casts a shadow moves, so the maps are drawn once. By night the
 * hero screen lights the near block. By day one fine map covers the near block,
 * and a coarse one the whole canyon.
 */
export function drawShadows({
  casters,
  keep,
  look,
  renderer,
  size,
  uniforms,
}: ShadowOptions) {
  const cast = (
    camera: OrthographicCamera | PerspectiveCamera,
    target: Vector3,
    mapSize: number,
    map: { value: Texture | null },
    view: { value: Matrix4 }
  ) => {
    const depth = keep(new DepthTexture(mapSize, mapSize, UnsignedIntType))
    const output = keep(
      new WebGLRenderTarget(mapSize, mapSize, { depthTexture: depth })
    )

    depth.compareFunction = LessEqualCompare
    depth.minFilter = LinearFilter
    depth.magFilter = LinearFilter
    camera.lookAt(target)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    renderer.setRenderTarget(output)
    renderer.clear()
    renderer.render(casters, camera)
    renderer.setRenderTarget(null)
    map.value = depth
    view.value.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    )
  }

  if (!look.sun) {
    const screen = new PerspectiveCamera(48, 1, 60, 240)

    screen.position.copy(uniforms.uHeroPos.value)
    cast(
      screen,
      new Vector3(-25, 26, -68),
      size,
      uniforms.uKeyMap,
      uniforms.uKeyView
    )

    return
  }

  const sun = uniforms.uSunDir.value
  const canyon = new Vector3(0, 60, -330)
  const coarse = new OrthographicCamera(-430, 430, 330, -330, 10, 2200)
  const block = new Vector3(-30, 30, -66)
  const fine = new OrthographicCamera(-62, 62, 52, -52, 10, 500)

  coarse.position.copy(canyon).addScaledVector(sun, 1200)
  fine.position.copy(block).addScaledVector(sun, 260)
  cast(coarse, canyon, canyonMapSize, uniforms.uSunMap, uniforms.uSunView)
  cast(fine, block, size, uniforms.uKeyMap, uniforms.uKeyView)
}
