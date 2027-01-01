import { common } from "./glsl-common.ts"

/* A screen is drawn with its steel rim, 1.3 m wide, which catches the color of
 * the slide beside it. */
export const screenVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec2 aSize;
attribute vec2 aTurn;
attribute vec4 aShow;
attribute vec3 aWave;
varying vec2 vUV;
varying vec3 vP;
varying vec3 vN;
flat varying vec4 vShow;
flat varying vec3 vWave;
flat varying vec2 vSize;
flat varying float vPower;

void main() {
  vPower = gl_InstanceID == 0 ? 1. : BOARD_GAIN;
  vec3 X = vec3(aTurn.x, 0., -aTurn.y);
  vN = vec3(aTurn.y, 0., aTurn.x);
  vec2 full = aSize + 2.6;
  vP = aPos + X * position.x * full.x + vec3(0., position.y * full.y, 0.) + vN * .1;
  vUV = vec2(.5) + vec2(position.x, -position.y) * full / aSize;
  vShow = aShow;
  vWave = aWave;
  vSize = aSize;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, vP.y * uFlip, vP.z, 1.);
}
`

/* aShow: old slide, new slide, progress 0..1, seed. aWave: where the change
 * starts and how far it has to go. The new slide arrives cabinet by cabinet,
 * first in coarse blocks. */
export const screenFragment = /* glsl */ `
${common}
uniform float uSlideGain[SLIDE_COUNT];
uniform float uGain;
varying vec2 vUV;
varying vec3 vP;
varying vec3 vN;
flat varying vec4 vShow;
flat varying vec3 vWave;
flat varying vec2 vSize;
flat varying float vPower;

float h2(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 slide(vec2 uv, float i, vec2 dx, vec2 dy) {
  return textureGrad(uSlides, vec3(uv, i), dx, dy).rgb * uSlideGain[int(i + .5)];
}

void main() {
  vec2 uv = clamp(vUV, 0., 1.);
  vec2 cab = vec2(32., 18.);
  vec2 c = min(floor(uv * cab), cab - 1.);
  vec2 dx = dFdx(vUV) * .8;
  vec2 dy = dFdy(vUV) * .8;
  float rnd = h2(c + vShow.w * 91.);
  float way = length(((c + .5) / cab - vWave.xy) * vec2(1.778, 1.));
  float t = vShow.z * (vWave.z + .44) - way - rnd * .09;
  float k = vShow.z >= 1. ? 1. : clamp(t / .34, 0., 1.);
  vec3 col;
  if (k <= 0.) {
    col = slide(uv, vShow.x, dx, dy);
  } else if (k >= .86) {
    col = slide(uv, vShow.y, dx, dy);
  } else {
    float cells = k < .34 ? 1. : k < .6 ? 4. : 16.;
    vec2 g = cab * cells;
    vec2 q = (floor(uv * g) + .5) / g;
    col = textureLod(uSlides, vec3(q, vShow.y), k < .34 ? 5. : k < .6 ? 3. : 1.).rgb
      * uSlideGain[int(vShow.y + .5)];
    col *= smoothstep(0., .1, k) * (1. + .9 * (1. - k) * (1. - k));
  }
  /* LED packages and cabinet seams, each faded out before it reaches the pixel
   * grid. */
  vec2 leds = vec2(384., 216.);
  vec2 fw = fwidth(vUV * leds);
  vec2 lp = fract(vUV * leds) - .5;
  col *= mix(
    1.,
    smoothstep(.5, .22, length(lp)) * 1.9,
    smoothstep(.5, .22, max(fw.x, fw.y)) * .6
  );
  vec2 cf = abs(fract(vUV * cab) - .5);
  vec2 cw = fwidth(vUV * cab);
  float seam = max(
    smoothstep(.5 - cw.x * .9, .5, cf.x),
    smoothstep(.5 - cw.y * .9, .5, cf.y)
  ) * smoothstep(.07, .01, max(cw.x, cw.y));
  col *= (1. - .09 * seam) * (.985 + .03 * h2(c * 1.7 + vShow.w));
  vec3 v = normalize(eye() - vP);
  v.y *= uFlip;
  float face = max(dot(v, vN), 0.);
  col = (col + .002) * uGain * vPower * mix(.6, 1., pow(face, .6));
#ifdef DAY
  col += skyColor(reflect(-v, vN)) * .012;
#endif
  /* Steel rim: an inner lip lit by the nearest part of the slide, then a dark
   * face with a thin worn edge. */
  vec2 beyond = max(abs(vUV - .5) - .5, 0.) * vSize;
  float rim = max(beyond.x, beyond.y);
  float aa = max(fwidth(rim), .02);
  if (rim > 0.) {
    float now = vShow.z > .5 ? vShow.y : vShow.x;
    vec3 spill = textureLod(uSlides, vec3(clamp(uv, .03, .97), now), 5.).rgb
      * uSlideGain[int(now + .5)] * uGain;
    float lip = smoothstep(.42 + aa, .42, rim);
    float edge = smoothstep(1.18 - aa, 1.18 + aa, rim);
    vec3 steel = BEZEL * (1. + 2.4 * edge)
      + spill * (.34 * lip + .05 * exp(-rim * 2.4) + .10 * edge);
    col = mix(col, steel, smoothstep(0., aa, rim));
  }
  float far = smoothstep(260., 700., distance(uEye, vP));
  gl_FragColor = vec4(
    fogged(col, vP, mix(SCREEN_FOG, .6, far)), mix(SCREEN_VEIL, .5, far)
  );
}
`
