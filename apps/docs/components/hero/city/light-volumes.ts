import { Data3DTexture, DataUtils, HalfFloatType, LinearFilter } from "three"
import type { Blocker } from "./builder.ts"
import type { LightPatch } from "./light.ts"
import { bakeLight, lightVolume, patchesPerGrid } from "./light.ts"
import type { Keep } from "./trash.ts"
import type { Uniforms } from "./uniforms.ts"

/* The baked light as textures. The first grid holds the hero screen and the
 * board beside it. */
export function createLightVolumes(
  patches: readonly LightPatch[],
  blockers: readonly Blocker[],
  uniforms: Uniforms,
  keep: Keep
) {
  const [countX, countY, countZ] = lightVolume.cells

  const volumes = [uniforms.uVol0, uniforms.uVol1, uniforms.uVol2].map(
    (uniform) => {
      const data = new Uint16Array(countX * countY * countZ * patchesPerGrid)
      const texture = keep(new Data3DTexture(data, countX, countY, countZ))

      texture.type = HalfFloatType
      texture.minFilter = LinearFilter
      texture.magFilter = LinearFilter
      uniform.value = texture

      return { data, texture }
    }
  )

  const bake = async (index: number) => {
    const { data, texture } = volumes[index]
    const first = index * patchesPerGrid
    const grid = await bakeLight(
      patches.slice(first, first + patchesPerGrid),
      blockers
    )

    for (const [cell, light] of grid.entries()) {
      data[cell] = DataUtils.toHalfFloat(light)
    }

    texture.needsUpdate = true
  }

  return {
    bakeFirst: () => bake(0),
    async bakeRest() {
      await bake(1)
      await bake(2)
    },
  }
}
