import type { BufferGeometry, ShaderMaterialParameters } from "three"
import {
  AdditiveBlending,
  BoxGeometry,
  CustomBlending,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  ZeroFactor,
} from "three"
import type { createBillboards } from "./billboards.ts"
import type { Box, City } from "./builder.ts"
import { carModels } from "./cars.ts"
import {
  beamFragment,
  beamVertex,
  glowFragment,
  glowVertex,
  rainFragment,
  rainVertex,
  skyFragment,
  skyVertex,
  steamFragment,
  steamVertex,
} from "./glsl-air.ts"
import { shadowFragment, solidFragment, solidVertex } from "./glsl-buildings.ts"
import {
  carFragment,
  carVertex,
  craftFragment,
  craftVertex,
  lampFragment,
  lampVertex,
} from "./glsl-cars.ts"
import { bareFragment } from "./glsl-passes.ts"
import { screenFragment, screenVertex } from "./glsl-screens.ts"
import {
  mistFragment,
  mistVertex,
  streetFragment,
  streetVertex,
  underFragment,
  underVertex,
} from "./glsl-street.ts"
import type { Look } from "./look.ts"
import { range } from "./math.ts"
import { createRandom } from "./random.ts"
import type { createTraffic } from "./traffic.ts"
import { buildCraft, carCount } from "./traffic.ts"
import type { Keep } from "./trash.ts"
import type { Uniforms } from "./uniforms.ts"

/* The meshes of the city. Everything is instanced, and the vertex shaders place
 * the instances. */

/* Later ones are drawn on top. */
const order = {
  blocks: 0,
  rods: 1,
  screens: 2,
  vehicles: 3,
  street: 4,
  sky: 5,
  ground: 6,
  beams: 7,
  lights: 8,
  rain: 9,
}

/* Light that is added to the picture. Both sides are drawn, because the mirror
 * image turns every quad around. */
const glow: ShaderMaterialParameters = {
  blending: AdditiveBlending,
  depthWrite: false,
  premultipliedAlpha: true,
  side: DoubleSide,
  transparent: true,
}

interface InstanceData {
  isLive?: boolean
  size: number
  values: Float32Array
}

const fixed = (values: Float32Array, size: number): InstanceData => ({
  size,
  values,
})

/* Written again for every picture. */
const live = (values: Float32Array, size: number): InstanceData => ({
  isLive: true,
  size,
  values,
})

function columns<T>(items: readonly T[], pick: (item: T) => number[]) {
  return new Float32Array(items.flatMap(pick))
}

/* How far a box is from the viewer at least. */
function distanceOf({ middle: [x, , z], size }: Box) {
  const half = Math.max(size[0], size[2]) / 2

  return Math.hypot(
    Math.max(0, Math.abs(x) - half),
    Math.max(0, Math.abs(z) - half)
  )
}

interface WorldOptions {
  billboards: ReturnType<typeof createBillboards>
  city: City
  dropCount: number
  keep: Keep
  look: Look
  slideCount: number
  traffic: ReturnType<typeof createTraffic>
  uniforms: Uniforms
}

type CreateMaterial = (
  vertexShader: string,
  fragmentShader: string,
  options?: ShaderMaterialParameters
) => ShaderMaterial

export function createWorld({
  billboards,
  city,
  dropCount,
  keep,
  look,
  slideCount,
  traffic,
  uniforms,
}: WorldOptions) {
  const scene = new Scene()
  const outline = new Scene()
  const root = new Group()
  const liveAttributes: InstancedBufferAttribute[] = []
  const cube = keep(new BoxGeometry(1, 1, 1))
  const quad = keep(new PlaneGeometry(1, 1))
  const rod = keep(new CylinderGeometry(0.5, 0.5, 1, 10, 1))

  scene.add(root)

  const createMaterial: CreateMaterial = (
    vertexShader,
    fragmentShader,
    options = {}
  ) =>
    keep(
      new ShaderMaterial({
        fragmentShader,
        uniforms,
        vertexShader,
        ...options,
        defines: {
          ...look.defines,
          CARS: carCount,
          COVERS: city.covers.length,
          SLIDE_COUNT: slideCount,
          ...options.defines,
        },
      })
    )

  const instance = (
    base: BufferGeometry,
    count: number,
    data: Record<string, InstanceData>
  ) => {
    const geometry = keep(new InstancedBufferGeometry())

    geometry.index = base.index
    geometry.instanceCount = count

    for (const [name, attribute] of Object.entries(base.attributes)) {
      geometry.setAttribute(name, attribute)
    }

    for (const [name, { isLive, size, values }] of Object.entries(data)) {
      const attribute = new InstancedBufferAttribute(values, size)

      geometry.setAttribute(name, attribute)

      if (isLive) {
        attribute.setUsage(DynamicDrawUsage)
        liveAttributes.push(attribute)
      }
    }

    return geometry
  }

  const add = (
    geometry: BufferGeometry,
    material: ShaderMaterial,
    renderOrder: number
  ) => {
    const mesh = new Mesh(geometry, material)

    mesh.frustumCulled = false
    mesh.renderOrder = renderOrder
    root.add(mesh)

    /* The outline is what leaves depth behind, with shaders that compile at
     * once. */
    if (material.depthWrite) {
      const { defines, side, vertexShader } = material
      const bare = new Mesh(
        geometry,
        createMaterial(vertexShader, bareFragment, { defines, side })
      )

      bare.frustumCulled = false
      outline.add(bare)
    }

    return mesh
  }

  /* What stands in front is drawn first and spares the pixels behind it. */
  const boxes = [...city.boxes].sort((a, b) => distanceOf(a) - distanceOf(b))
  const { lamps, screens, tubes } = city
  const blocks = instance(cube, boxes.length, {
    aMat: fixed(
      columns(boxes, ({ emit, layer, seed, tint }) => [
        layer,
        seed,
        emit,
        tint,
      ]),
      4
    ),
    aPos: fixed(
      columns(boxes, ({ middle }) => middle),
      3
    ),
    aSize: fixed(
      columns(boxes, ({ size }) => size),
      3
    ),
    aTurn: fixed(
      columns(boxes, ({ cos, sin }) => [cos, sin]),
      2
    ),
  })
  const rods = instance(rod, tubes.length, {
    aPos: fixed(
      columns(tubes, ({ middle }) => middle),
      3
    ),
    aSize: fixed(
      columns(tubes, ({ size }) => size),
      3
    ),
    aTurn: fixed(
      columns(tubes, ({ cos, sin, tilt, tint }) => [cos, sin, tilt, tint]),
      4
    ),
  })
  const tubeDefines = { TUBE: "" }

  add(blocks, createMaterial(solidVertex, solidFragment), order.blocks)
  add(
    rods,
    createMaterial(solidVertex, solidFragment, { defines: tubeDefines }),
    order.rods
  )
  add(
    instance(quad, screens.length, {
      aPos: fixed(
        columns(screens, ({ middle }) => middle),
        3
      ),
      aShow: live(billboards.shows, 4),
      aSize: fixed(
        columns(screens, ({ height, width }) => [width, height]),
        2
      ),
      aTurn: fixed(
        columns(screens, ({ yaw }) => [Math.cos(yaw), Math.sin(yaw)]),
        2
      ),
      aWave: live(billboards.waves, 3),
    }),
    createMaterial(screenVertex, screenFragment),
    order.screens
  )

  /* Craft in the sky. */
  const { sky, street } = traffic
  const lights = createMaterial(glowVertex, glowFragment, glow)
  const beams = createMaterial(beamVertex, beamFragment, glow)

  add(
    instance(keep(buildCraft()), sky.count, {
      aDir: live(sky.directions, 3),
      aPos: live(sky.positions, 3),
    }),
    createMaterial(craftVertex, craftFragment),
    order.vehicles
  )
  add(
    instance(quad, sky.count, {
      aBeam: live(sky.beams, 2),
      aDir: live(sky.directions, 3),
      aPos: live(sky.positions, 3),
    }),
    beams,
    order.beams
  )
  add(
    instance(quad, sky.count * 2, {
      aBlink: fixed(new Float32Array(sky.count * 2), 1),
      aColor: live(sky.lightColors, 4),
      aPos: live(sky.lightPositions, 3),
    }),
    lights,
    order.lights
  )

  /* The street, and what the cars do to it. Alpha of the picture is left alone,
   * because finalFragment reads it. */
  const ground = [
    add(
      keep(quad.clone().rotateX(-Math.PI / 2)),
      createMaterial(streetVertex, streetFragment),
      order.street
    ),
  ]
  const under = instance(quad, carCount, {
    aPos: live(street.positions, 3),
    aShape: fixed(street.shapes, 4),
    aState: live(street.states, 4),
    aTurn: live(street.turns, 4),
  })

  ground.push(
    add(
      under,
      createMaterial(underVertex, underFragment, {
        blendDst: OneMinusSrcAlphaFactor,
        blendDstAlpha: OneFactor,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendSrcAlpha: ZeroFactor,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -4,
        premultipliedAlpha: true,
        side: DoubleSide,
        transparent: true,
      }),
      order.ground
    )
  )
  add(
    quad,
    createMaterial(skyVertex, skyFragment, { depthWrite: false }),
    order.sky
  )
  add(
    instance(quad, lamps.length, {
      aBlink: fixed(
        columns(lamps, ({ blink }) => [blink]),
        1
      ),
      aColor: fixed(
        columns(lamps, ({ color, size }) => [...color, size]),
        4
      ),
      aPos: fixed(
        columns(lamps, ({ position }) => position),
        3
      ),
    }),
    lights,
    order.lights
  )

  /* Cars stand in the arrays in runs of one model. */
  const paint = createMaterial(carVertex, carFragment, { side: DoubleSide })

  for (const [model, { build }] of carModels.entries()) {
    const first = street.models.indexOf(model)
    const end = street.models.lastIndexOf(model) + 1
    const part = (values: Float32Array, size: number) =>
      values.subarray(first * size, end * size)

    add(
      instance(keep(build()), end - first, {
        aPaint: fixed(part(street.paints, 3), 3),
        aPos: live(part(street.positions, 3), 3),
        aShape: fixed(part(street.shapes, 4), 4),
        aState: live(part(street.states, 4), 4),
        aTurn: live(part(street.turns, 4), 4),
      }),
      paint,
      order.vehicles
    )
  }

  add(
    instance(quad, carCount * 2, {
      aAxis: live(street.lampAxes, 4),
      aColor: live(street.lampColors, 4),
      aPos: live(street.lampPositions, 3),
    }),
    createMaterial(lampVertex, lampFragment, glow),
    order.lights
  )

  /* Steam over the vents: nine puffs each, which rise one after the other. */
  const steamRandom = createRandom(3)
  const puffs = city.vents.flatMap((vent) =>
    range(9).map((index) => {
      const age = (index + steamRandom() * 0.5) / 9

      return { ...vent, age, seed: steamRandom() }
    })
  )
  const steam: ShaderMaterialParameters = look.sun
    ? { depthWrite: false, side: DoubleSide, transparent: true }
    : glow

  add(
    instance(quad, puffs.length, {
      aPos: fixed(
        columns(puffs, ({ position, size }) => [...position, size]),
        4
      ),
      aSeed: fixed(
        columns(puffs, ({ age, seed }) => [age, seed]),
        2
      ),
    }),
    createMaterial(steamVertex, steamFragment, steam),
    order.ground
  )

  /* Rain, and what it makes visible: headlight beams, and mist behind cars. */
  if (look.hasRain) {
    add(
      instance(quad, carCount, {
        aBeam: live(street.headBeams, 2),
        aDir: live(street.headDirections, 3),
        aPos: live(street.headPositions, 3),
      }),
      beams,
      order.beams
    )
    ground.push(
      add(under, createMaterial(mistVertex, mistFragment, glow), order.beams),
      add(
        instance(quad, dropCount, {
          aSeed: fixed(
            Float32Array.from({ length: dropCount * 4 }, createRandom(9)),
            4
          ),
        }),
        createMaterial(rainVertex, rainFragment, glow),
        order.rain
      )
    )
  }

  /* What casts shadows. None of it moves. */
  const casters = new Scene()

  for (const [geometry, defines] of [
    [blocks, {}],
    [rods, tubeDefines],
  ] as const) {
    const mesh = new Mesh(
      geometry,
      createMaterial(solidVertex, shadowFragment, { defines, side: DoubleSide })
    )

    mesh.frustumCulled = false
    casters.add(mesh)
  }

  return {
    casters,
    createMaterial,
    /* The same city for the lines of the opening scan. */
    outline,
    quad,
    /* The mirror image of the city for the wet street. Every vertex is
     * reflected by uFlip, and the turned root corrects the winding. */
    setMirrored(isMirrored: boolean) {
      uniforms.uFlip.value = isMirrored ? -1 : 1
      root.scale.y = isMirrored ? -1 : 1

      for (const mesh of ground) {
        mesh.visible = !isMirrored
      }
    },
    scene,
    /* Sends what moves to the graphics card with the next picture. */
    touchLive() {
      for (const attribute of liveAttributes) {
        attribute.needsUpdate = true
      }
    },
  }
}

export type World = ReturnType<typeof createWorld>
