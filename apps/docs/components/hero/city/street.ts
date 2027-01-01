import { heroBoard } from "./hero-board.ts"

/*
 * The street: down the canyon, one arc, then on past the hero tower. A place on
 * it is `along`, metres on the middle line from where the arc begins, and
 * `off`, metres beside that line, positive towards the viewer. Cars and shader
 * use the same formula, so lanes, markings and curbs agree. Cars with a
 * positive `off` drive towards larger `along`, the others back.
 */

const centre = { x: 47.5, z: -202.5 }
const radius = 52
const turn = Math.PI / 2 + heroBoard.yaw
const turnSin = Math.sin(turn)
const turnCos = Math.cos(turn)

/* Where the canyon street lies in the world, as the z of `along` zero. */
export const arcStart = centre.z
export const arcLength = radius * turn
const halfWidth = 25
export const laneWidth = 4.2
export const medianHalf = 1.9

/* The middle of the hero tower along the street, and how far its front is from
 * the middle line. */
export const heroAlong = arcLength + 23.3
export const heroOff = 47

export const streetLamps = {
  height: 5.4,
  off: 26.6,
  /* Metres from lamp to lamp. */
  spacing: { canyon: 21, hero: 11, near: 22 },
}

/* Where the first lamp of the canyon stands. */
export const firstLampZ = -246

interface StreetPlace {
  dx: number
  dz: number
  x: number
  z: number
}

/* The place in the world, and the direction in which `along` grows there. */
export function place(along: number, off: number): StreetPlace {
  const reach = radius + off

  if (along < 0) {
    return { dx: 0, dz: 1, x: centre.x - reach, z: centre.z + along }
  }

  if (along < arcLength) {
    const dx = Math.sin(along / radius)
    const dz = Math.cos(along / radius)

    return { dx, dz, x: centre.x - reach * dz, z: centre.z + reach * dx }
  }

  const beyond = along - arcLength

  return {
    dx: turnSin,
    dz: turnCos,
    x: centre.x - reach * turnCos + beyond * turnSin,
    z: centre.z + reach * turnSin + beyond * turnCos,
  }
}

const glsl = (value: number) => value.toFixed(5)

/* street() gives the metres along the street and off its middle line for a
 * point of the ground, by the formula in place(). */
export const streetGlsl = /* glsl */ `
#define HALF ${glsl(halfWidth)}
#define LANE ${glsl(laneWidth)}
#define MEDIAN ${glsl(medianHalf)}
#define ARC ${glsl(arcLength)}
vec2 street(vec2 p) {
  vec2 q = p - vec2(${glsl(centre.x)}, ${glsl(centre.z)});
  if (q.y < 0.) {
    return vec2(q.y, -q.x - ${glsl(radius)});
  }
  float l = dot(q, vec2(${glsl(turnSin)}, ${glsl(turnCos)}));
  if (l > 0.) {
    return vec2(ARC + l, dot(q, vec2(${glsl(-turnCos)}, ${glsl(turnSin)})) - ${glsl(radius)});
  }
  return vec2(${glsl(radius)} * atan(q.y, -q.x), length(q) - ${glsl(radius)});
}

/* Light of the street lamps on the ground. */
float lampPools(vec2 st) {
  float beside = abs(st.y) - ${glsl(streetLamps.off)};
  float every = ${glsl(streetLamps.spacing.near)};
  if (st.x < 0.) {
    every = ${glsl(streetLamps.spacing.canyon)};
  } else if (st.y < 0.) {
    every = ${glsl(streetLamps.spacing.hero)};
  }
  float from = st.x < 0. ? ${glsl(arcStart - firstLampZ)} : ${glsl(-heroAlong)};
  float a = sin(3.14159 * (st.x + from) / every) * every / 3.14159;
  float d = beside * beside + a * a;
  float there = max(
    smoothstep(-12., -30., st.x),
    smoothstep(${glsl(arcLength - 22)}, ${glsl(arcLength)}, st.x)
  );
  return there * 160. / pow(29. + d, 1.5);
}
`
