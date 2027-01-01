import { common } from "./glsl-common.ts"

export const skyVertex = /* glsl */ `
varying vec2 vNdc;

void main() {
  vNdc = position.xy * 2.;
  gl_Position = vec4(vNdc, 1., 1.);
}
`

export const skyFragment = /* glsl */ `
${common}
uniform mat4 uInverse;
varying vec2 vNdc;

void main() {
  vec4 q = uInverse * vec4(vNdc, 1., 1.);
  vec3 d = normalize(q.xyz / q.w - uEye);
  d.y *= uFlip;
  vec3 c = skyColor(vec3(d.x, max(d.y, -.02), d.z));
  vec2 p = d.xz / max(d.y + .22, .1);
  float a = texture(uNoise, p * .05 + uTime * .0006).x;
  float b = texture(uNoise, p * .13 - uTime * .0011).y;
  float cloud = smoothstep(.32, .8, a * .7 + b * .4);
#ifdef DAY
  float veil = smoothstep(
    .50,
    .86,
    texture(uNoise, p * vec2(.10, .030) + uTime * .0008).x * .75
      + b * .35
  );
  c = mix(c, vec3(.90, .94, .96), veil * .62 * smoothstep(-.02, .16, d.y));
#else
  c *= .72 + .62 * cloud;
#endif
  gl_FragColor = vec4(c, 1.);
}
`

export const glowVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec4 aColor;
attribute float aBlink;
varying vec2 vQ;
varying vec3 vC;

void main() {
  vec4 q = viewMatrix * vec4(aPos.x, aPos.y * uFlip, aPos.z, 1.);
  float px = -q.z * 2. / (projectionMatrix[1][1] * uRes.y);
  float size = max(aColor.w, px * 1.1);
  float t = exp(-fogDepth(eye(), aPos));
  float on = aBlink > 0.
    ? .12
      + smoothstep(
        .55, .95, sin(uTime * (1.1 + aBlink * .7) + aBlink * 40.)
      )
    : 1.;
  vC = aColor.rgb * on * t * (aColor.w * aColor.w) / (size * size) * LAMP_GAIN;
  /* The mirror image is coarse, and a wet street draws a lamp out into a long
   * streak. */
  if (uFlip < 0.) {
    vC *= mix(vec3(1.), vec3(5.4, 3.5, 2.), step(aColor.b, aColor.r * .6));
    size *= 1.25;
  }
  vQ = position.xy * 2.;
  q.xy += position.xy * size * 5.;
  gl_Position = projectionMatrix * q;
}
`

export const glowFragment = /* glsl */ `
varying vec2 vQ;
varying vec3 vC;

void main() {
  float r = length(vQ);
  float a = exp(-r * r * 26.) * 3. + .07 * pow(max(1. - r, 0.), 3.);
  gl_FragColor = vec4(vC * a, 0.);
}
`

/* A beam is a quad turned to the viewer around its own axis. */
export const beamVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec3 aDir;
attribute vec2 aBeam;
varying vec2 vQ;
varying float vA;
varying float vUp;

void main() {
  float l = position.x + .5;
  vec3 p = aPos + aDir * l * aBeam.x;
  vec3 side = normalize(cross(aDir, p - eye() * vec3(1., uFlip, 1.)));
  p += side * position.y * mix(.8, aBeam.x * .34, l);
  vQ = vec2(l, position.y * 2.);
  vUp = p.y;
  vA = aBeam.y * exp(-fogDepth(eye(), aPos))
    * (.25 + .75 * rest(abs(dot(aDir, normalize(p - uEye))), .5));
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.);
}
`

export const beamFragment = /* glsl */ `
varying vec2 vQ;
varying float vA;
varying float vUp;

void main() {
  float e = max(1. - vQ.y * vQ.y, 0.);
  float a = smoothstep(0., .10, vQ.x) * pow(clamp(1. - vQ.x, 0., 1.), 2.5) * e * e
    / (.35 + vQ.x * 2.4);
  gl_FragColor = vec4(vec3(1., .95, .86) * a * vA * smoothstep(0., .45, vUp), 0.);
}
`

/* Every tenth drop falls close to the lens, where it is out of focus: wide,
 * soft and faint. Drops between the viewer and the hero screen are held back,
 * so the slide stays clean. */
export const rainVertex = /* glsl */ `
${common}
attribute vec4 aSeed;
uniform vec3 uWind;
uniform vec3 uFall;
uniform vec2 uStorm;
varying vec2 vQ;
varying vec3 vC;

vec2 overHero(vec3 p) {
  vec3 to = p - uEye;
  vec3 hit = uEye + to * dot(uHeroPos - uEye, uHeroN) / min(dot(to, uHeroN), -.01)
    - uHeroPos;
  return smoothstep(uHeroHalf + 7., uHeroHalf - 1., abs(vec2(dot(hit, uHeroX), hit.y)));
}

void main() {
  bool near = gl_InstanceID % 10 == 0;
  vec3 box = near ? vec3(17., 13., 9.) : vec3(96., 64., 120.);
  vec3 o = uEye + (near ? vec3(1., 0., -8.5) : vec3(8., 0., -62.));
  vec3 p = aSeed.xyz * box + uFall * (.85 + .3 * aSeed.w);
  p = o + mod(p - o, box) - box * .5;
  vec3 dir = normalize(uWind);
  vec3 to = p - uEye;
  float d = length(to);
  float px = d * 2. / (projectionMatrix[1][1] * uRes.y);
  float w = max(near ? .012 + .030 * smoothstep(13., 4., d) : .020, px * .55);
  float len = near ? 1.1 + aSeed.w * .7 : 1.5 + aSeed.w * 1.3;
  vec3 side = normalize(cross(dir, to));
  vec3 at = p;
  p += dir * position.y * len + side * position.x * w * 2.;
  /* Drops over the copy stay dim, also in the lamp. */
  float calm = smoothstep(-.24, -.05, (at.x - uEye.x) / max(uEye.z - at.z, 1.));
  vec3 l;
  float lamp = lampShape(at, l) * mix(.07, 1., calm);
  /* Seen in front of the hero screen, drops fade out, at whichever end of the
   * streak lies over it. */
  vec2 over = max(overHero(at), overHero(p));
  float clear = 1. - over.x * over.y;
  lamp = min(lamp, .32) * smoothstep(8., 34., near ? 20. : d) * clear;
  vec3 c = screenGlow(at) * 1.1 * mix(near ? 0. : .12, 1., clear)
    + vec3(.009, .011, .012) * clear
    + lamp * vec3(1.9, 1.84, 1.74) * (near ? .25 : 1.);
  float speck = fract(aSeed.w * 7.3);
  vC = c * mix(.6, 1., calm) * (
    near
      ? .20 * smoothstep(3.6, 6., d) * (.4 + speck) * .018 / w
      : (.020 / w) * smoothstep(9., 20., d) * (.35 + 1.7 * speck * speck)
  );
  vQ = position.xy * 2.;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  /* uStorm: how much harder it rains below a height in the picture. Portrait
   * screens keep the copy above it calm. */
  vC *= 1.
    + (near ? 2. : 1.) * uStorm.x
      * smoothstep(uStorm.y, uStorm.y - .3, gl_Position.y / gl_Position.w);
}
`

/* Added light leaves alpha alone: there it says how much haze may lie over the
 * pixel (see finalFragment). */
export const rainFragment = /* glsl */ `
varying vec2 vQ;
varying vec3 vC;

void main() {
  vec2 e = max(1. - vQ * vQ, 0.);
  gl_FragColor = vec4(vC * e.x * e.y, 0.);
}
`

export const steamVertex = /* glsl */ `
${common}
attribute vec4 aPos;
attribute vec2 aSeed;
uniform vec3 uWind;
varying vec2 vUV;
varying vec4 vC;
varying float vS;

void main() {
  float life = fract(aSeed.x + uTime * (.055 + .02 * aSeed.y));
  float s = aPos.w * (1.6 + life * 13.);
  vec3 p = aPos.xyz
    + vec3(
      uWind.x * 15. * life * life,
      24. * life - 7. * life * life,
      sin(aSeed.y * 40.) * 3. * life
    ) * sqrt(aPos.w);
  vec4 q = viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.);
  q.xy += position.xy * s;
  vec3 l;
  float lamp = lampShape(p, l);
#ifdef DAY
  vec3 c = vec3(.86, .90, .93);
#else
  vec3 c = vec3(.008, .011, .013) + screenGlow(p) * .26 + lamp * .10;
#endif
  vC = vec4(c, smoothstep(0., .12, life) * (1. - life) * (1. - life) * .5);
  vUV = position.xy;
  vS = aSeed.x * 7. + life * .25;
#ifdef DAY
  vC.rgb = fogged(vC.rgb, p);
#else
  vC.rgb *= exp(-fogDepth(eye(), p));
#endif
  gl_Position = projectionMatrix * q;
}
`

export const steamFragment = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vUV;
varying vec4 vC;
varying float vS;

void main() {
  float r = length(vUV) * 2.;
  float n = texture(uNoise, vUV * .32 + vS).x * .7
    + texture(uNoise, vUV * .8 - vS * .7).y * .5;
  float a = smoothstep(1., .15, r + (n - .6) * 1.1) * vC.a;
#ifdef DAY
  gl_FragColor = vec4(vC.rgb, a);
#else
  gl_FragColor = vec4(vC.rgb * a, 0.);
#endif
}
`
