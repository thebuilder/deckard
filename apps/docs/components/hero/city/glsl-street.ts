import { common, shadows } from "./glsl-common.ts"
import { streetGlsl } from "./street.ts"

/* The street lies at y = 0 and mirrors the city drawn upside down. Standing
 * water shows that image nearly sharp; damp asphalt shows it drawn out into
 * streaks, the more so the farther a light is from the ground. */
export const streetVertex = /* glsl */ `
${common}
varying vec3 vP;

void main() {
  vP = vec3(position.x * 2600., 0., position.z * 2600. - 1100.);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`

export const streetFragment = /* glsl */ `
${common}
${shadows}
${streetGlsl}
uniform sampler2D uMirror;
uniform sampler2D uStreak;
uniform highp sampler2D uMirrorDepth;
uniform sampler2D uRoad;
varying vec3 vP;

float h2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/* Rain: every cell holds one drop at a time, at a new place each time, and the
 * ring it sends out. */
vec2 rings(vec2 p, float cell, float seed, inout float spark) {
  vec2 q = p / cell;
  vec2 id = floor(q);
  float s = h2(id + seed);
  float age = uTime * (.8 + .6 * s) + s * 17.;
  float n = floor(age);
  float t = age - n;
  vec2 o = (
    fract(q) - .5
      - (vec2(h2(id + n * 1.7 + seed), h2(id.yx + n * 2.3 - seed)) - .5)
        * .56
  ) * cell;
  float d = length(o);
  float big = .35 + .65 * h2(id * 3.1 + n);
  float size = .5 * cell * .44 * big;
  float at = d - size * sqrt(t) * 1.9;
  spark += exp(-d * d * 110.) * exp(-t * 14.) * big;
  float wide = .05 + .08 * t;
  return o / max(d, .01) * -at / wide * exp(-at * at / (wide * wide)) * (1. - t)
    * (1. - t) * big * step(.25, h2(id - n + seed));
}

/* How much of a pixel a stripe covers: x is the distance to its middle, w half
 * its width, px half a pixel. Thin stripes far away fade evenly instead of
 * breaking up. */
float stripe(float x, float w, float px) {
  return clamp((min(x + px, w) - max(x - px, -w)) / (2. * px), 0., 1.);
}

/* The same for stripes that repeat. share is the painted part of the period. */
float dashes(float x, float period, float share, float px) {
  float c = stripe(abs(fract(x / period) - .5) * period, period * share * .5, px);
  return mix(c, share, smoothstep(.25, .6, px / period));
}

void main() {
  vec3 to = uEye - vP;
  float d = length(to);
  vec3 v = to / d;
  vec2 p = vP.xz;
  vec2 st = street(p);
  vec2 uv = gl_FragCoord.xy / uRes;
  float s = st.x;
  float t = st.y;
  float edge = abs(t) - HALF;
  vec2 dp = vec2(length(vec2(dFdx(t), dFdy(t))), length(vec2(dFdx(s), dFdy(s)))) * .5
    + 1e-4;
  float close = smoothstep(.34, .05, dp.y);
  vec4 near = texture(uRoad, p / 11.);
  vec4 wide = texture(uRoad, (p * mat2(.8, .6, -.6, .8)) / 53.);
  vec4 big = texture(uNoise, p / 97.);
  vec4 mid = texture(uNoise, p.yx / 29.);
  bool road = edge < 0.;
  float lane = (abs(t) - MEDIAN) / LANE;
  float k = floor(lane);
  /* Water gathers in hollows, along the curb and in the tracks between the lane
   * lines. */
  float hollow = big.x * .62 + mid.y * .34 + near.b * .16 + wide.b * .12;
  hollow += road ? .13 * smoothstep(3.2, .2, -edge) : DRY;
  float puddle = smoothstep(PUDDLE, PUDDLE + .07, hollow);
  float damp = smoothstep(PUDDLE - DAMP, PUDDLE, hollow);
  float grain = near.r;
  float paint = 0.;
  float worn = smoothstep(.30, .62, near.g * .5 + wide.r * .55 + mid.x * .22);
  float albedo, gloss;
  vec3 tone;
  if (road) {
    /* Lanes laid in strips at different times, patches, tarred seams and
     * covers. */
    float strip = h2(vec2(k, sign(t)) + 3.);
    float plot = floor(s / 19. + strip * 7.);
    float patch_ = step(.80, h2(vec2(plot, k * sign(t) + 9.)))
      * step(.12, fract(s / 19. + strip * 7.)) * step(.1, fract(lane))
      * step(fract(lane), .9);
    albedo = ASPHALT * (.80 + .34 * strip) * (.62 + .76 * grain) * (.78 + .44 * wide.r)
      * mix(1., .72, patch_);
    float seam = max(
      stripe(abs(fract(lane + .5) - .5) * LANE - .16, .03, dp.x),
      stripe(abs(fract(s / 27. + strip) - .5) * 27., .045, dp.y)
    ) + near.g * .8 * close * smoothstep(.45, .6, wide.g + mid.w * .4);
    albedo *= 1. - .55 * min(seam, 1.);
    vec2 hole = vec2(fract(lane) - .5, (fract(s / 37. + strip * 5.) - .5) * 37. / LANE)
      * LANE;
    float r = length(hole);
    float rim = fwidth(r) + .01;
    float cover = smoothstep(.46 + rim, .46, r) * step(lane, 4.);
    albedo = mix(
      albedo,
      ASPHALT * (
        .9
          + .5 * step(.5, fract(hole.x * 6.))
            * step(.5, fract(hole.y * 6.))
      ) * (r > .40 ? .4 : 1.),
      cover * close
    );
    tone = vec3(.94, 1., 1.05);
    /* Lines between lanes, at the edges and beside the divider, and a crossing
     * at the mouth of the canyon. */
    float lines = stripe(abs(fract(lane + .5) - .5) * LANE, .075, dp.x)
      * step(.5, lane) * step(lane, 3.5) * dashes(s, 9., .36, dp.y);
    lines = max(
      lines,
      max(
        stripe(abs(t) - MEDIAN + .15, .07, dp.x),
        stripe(abs(t) - MEDIAN - LANE * 4. - .12, .075, dp.x)
      )
    );
    float walk = stripe(s + 27., 2.1, dp.y) * step(MEDIAN, abs(t)) * step(edge, -.6);
    lines = max(
      lines * (1. - stripe(s + 27., 4.4, dp.y)),
      max(
        walk * dashes(t, 1.3, .5, dp.x),
        stripe(s + 27. - sign(t) * -5.2, .22, dp.y) * step(MEDIAN, abs(t))
          * step(abs(t), MEDIAN + LANE * 4.)
      )
    );
    paint = lines * mix(1., .30, worn * .9) * (1. - .35 * grain * close);
    albedo = mix(albedo, PAINTED, paint);
    gloss = mix(
      .52 + .30 * damp - .22 * grain * close,
      .78,
      max(paint * .7, cover * close)
    );
    /* The gutter and the face of the curb. */
    albedo *= mix(1., .55, smoothstep(.5, .0, -edge));
  } else {
    /* Pavement in large slabs behind a curb of pale stone. */
    vec2 slab = vec2(t, s) / vec2(1.5, 2.4);
    slab.y += .5 * step(1., mod(slab.x, 2.));
    vec2 id = floor(slab);
    vec2 joint = (.5 - abs(fract(slab) - .5)) * vec2(1.5, 2.4);
    float each = h2(id);
    float gap = max(stripe(joint.x, .025, dp.x), stripe(joint.y, .025, dp.y))
      * smoothstep(.5, .2, dp.y);
    float stone = stripe(edge - .20, .20, dp.x);
    albedo = mix(
      SLAB * (.84 + .32 * each * close) * (.84 + .32 * grain)
        * (.80 + .4 * wide.r),
      SLAB * 1.5 * (.9 + .2 * grain),
      stone
    );
    albedo *= 1. - .5 * gap;
    tone = vec3(1., 1., .985);
    gloss = .46 + .26 * damp + .10 * each - .14 * grain * close;
    puddle *= 1. - stone;
  }
  vec2 slope = (vec2(near.a, wide.a) - .5) * .10 * (1. - puddle) * close;
  float spark = 0.;
#ifndef DAY
  float nearby = smoothstep(230., 110., d);
  if (nearby > 0.) {
    vec2 ring = rings(p, 1.1, 3., spark)
      + rings(p * mat2(.6, .8, -.8, .6), 1.9, 23., spark);
    slope += ring * .085 * nearby * puddle;
    spark *= nearby * (.35 + .65 * puddle);
  }
#endif
  slope += (
    vec2(
      texture(uNoise, p / 7.3 + uTime * .021).z,
      texture(uNoise, p.yx / 6.1 - uTime * .017).w
    ) - .5
  ) * .035 * puddle;
  /* How far the mirrored ray runs says how much a rough surface may spread it. */
  vec2 spot = clamp(uv + slope * vec2(.10, .24), .003, .997);
  float w0 = -(viewMatrix * vec4(vP, 1.)).z;
  float z1 = texture(uMirrorDepth, spot).r * 2. - 1.;
  float far = clamp(d * (2. * 4200. / (4201. - z1 * 4199.) / w0 - 1.), 0., 400.);
  float cosine = max(v.y, 0.);
  vec3 sharp = sane(textureLod(uMirror, spot, mix(1.6, .35, puddle)).rgb, 16.);
  vec3 drawn = sane(
    texture(uStreak, clamp(uv + slope * vec2(.16, .05), .003, .997)).rgb,
    16.
  );
  vec3 mirror = mix(
    mix(sharp, drawn, smoothstep(0., 26., far) * .92),
    mix(sharp, drawn, .10),
    puddle
  );
  float shine = mix(gloss * WET * (.45 + .55 * damp), 1., puddle);
#ifdef DAY
  float F = .035 + .93 * rest(cosine, 3.4);
  float sunny = sunAt(vP + vec3(0., .1, 0.));
  float dark = mix(1., .66, damp) * mix(1., .72, puddle);
  vec3 ground = tone * albedo * dark;
  vec3 color = ground * (
    vec3(.27, .33, .40) * (.62 + .38 * sunny)
      + vec3(2.56, 2.36, 2.10) * .86 * sunny * mix(1., .35, puddle)
  ) + ground * screenGlow(vP + vec3(0., 5., 0.)) * SCREEN_GAIN * .7;
  /* By day a slide in a puddle is a pale tint under the glare of the sky. */
  mirror = mix(
    mix(vec3(dot(mirror, vec3(.3, .55, .15))), mirror, .22),
    skyColor(vec3(-v.x, .35, -v.z)),
    .34
  );
  color = mix(color, mirror, F * shine);
#else
  float F = .05 + .92 * rest(cosine, 2.9);
  vec3 glow = screenGlow(vP + vec3(0., 6., 0.));
  glow = mix(vec3(dot(glow, vec3(.3, .55, .15))), glow, .88);
  vec3 ground = tone * albedo * mix(1., .62, damp) * mix(1., road ? .30 : .55, puddle);
  vec3 color = ground * (
    vec3(.030, .040, .046) + glow * SCREEN_GAIN * .62
      + vec3(1., .60, .28) * lampPools(st) * .50
  )
    + mirror * F * shine * MIRROR
      * (.72 + .56 * grain * (1. - puddle) * close + .28 * puddle)
    + spark * (glow * 1.6 + .035) * .5;
#endif
  vec3 l;
  float lamp = lampShape(vP, l);
  color += lamp * (
    ground * 1.3
      + shine * .5 * pow(
        max(
          dot(
            normalize(vec3(-slope.x, 1., -slope.y)),
            normalize(l + v)
          ),
          0.
        ),
        mix(60., 400., puddle)
      )
  );
  gl_FragColor = vec4(sane(fogged(color, vP), 60.), 1.);
}
`

/* What a car does to the ground: it takes light away below it and adds its own.
 * One quad each, laid over the street. */
export const underVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec4 aTurn;
attribute vec4 aState;
attribute vec4 aShape;
varying vec3 vP;
varying vec2 vL;
flat varying vec4 vState;
flat varying vec4 vShape;
flat varying vec2 vTurn;

void main() {
  vTurn = aTurn.xy;
  vL = vec2(position.x * 15., position.y * 36. + 7.);
  vState = aState;
  vShape = aShape;
  vP = vec3(
    aPos.x + aTurn.x * vL.y + aTurn.y * vL.x,
    .012,
    aPos.z + aTurn.y * vL.y - aTurn.x * vL.x
  );
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`

export const underFragment = /* glsl */ `
${common}
${shadows}
uniform sampler2D uRoad;
varying vec3 vP;
varying vec2 vL;
flat varying vec4 vState;
flat varying vec4 vShape;
flat varying vec2 vTurn;

void main() {
  float h = vState.z;
  float loose = 1. / (1. + h * .55);
  vec2 q = abs(vL) - vShape.xy;
  float gap = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  float shade = .88 * smoothstep(1.3 + h, -.7, gap) * loose;
  vec4 road = texture(uRoad, vP.xz / 11.);
  float rough = .45 + 1.1 * road.r;
  vec3 light = vec3(0.);
  float shine = 1.;
#ifdef DAY
  /* The shadow the sun casts lies beside the car, by as much as the car is off
   * the ground. */
  float lit = sunAt(vP + vec3(0., .1, 0.));
  vec2 o = uSunDir.xz / uSunDir.y * (.9 + h);
  vec2 a = abs(vL + vec2(o.x * vTurn.y - o.y * vTurn.x, dot(o, vTurn)))
    - vShape.xy * vec2(.95, .92);
  shade = 1.
    - (1. - shade * .8) * (
      1.
        - .62 * lit * smoothstep(
          .22 + h * .1,
          -.22 - h * .1,
          length(max(a, 0.)) + min(max(a.x, a.y), 0.)
        ) * smoothstep(9., 2., h)
    );
  shine = mix(1.4, .25, lit);
#endif
  vec3 hue = mix(vec3(.10, .72, 1.), vec3(1., .50, .12), vShape.z);
  light += hue * (
    .62 * exp(-max(gap + .25, 0.) * max(gap + .25, 0.) * .85)
      * smoothstep(-2.6, .2, gap) + .20 * exp(-max(gap, 0.) * .62)
  ) * loose * mix(.5, 1., rough);
  float ahead = vL.y - vShape.y;
  if (ahead > 0.) {
    float w = .42 + ahead * .17;
    vec2 x = (vec2(vL.x) + vec2(-.68, .68) * vShape.x) / w;
    vec2 b = exp(-x * x);
    light += vec3(1., .96, .88) * (b.x + b.y) * smoothstep(.2, 4.5, ahead)
      * smoothstep(22., 3., ahead) * .92 / (1. + ahead * ahead * .012) * rough
      / (1. + h * 1.2);
  } else if (vL.y < -vShape.y) {
    float back = -vL.y - vShape.y;
    float x = vL.x / (vShape.x + back * .28);
    light += vec3(1., .05, .03) * exp(-x * x * 1.4) * exp(-back * .42)
      * smoothstep(.0, .7, back) * (.55 + .8 * vState.x) * rough * loose;
  }
  float t = exp(-fogDepth(uEye, vP)) * vState.y;
  gl_FragColor = vec4(light * t * shine * CAR_LIGHT, shade * vState.y);
}
`

/* The mist a car draws behind it over a wet street: lit by the boards and its
 * own tail lamps. */
export const mistVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec4 aTurn;
attribute vec4 aState;
attribute vec4 aShape;
varying vec2 vQ;
varying vec3 vC;
flat varying float vSeed;

void main() {
  float l = .5 - position.x;
  vec3 f = vec3(aTurn.x, 0., aTurn.y);
  vec3 p = aPos - f * (aShape.y * .8 + l * 9.);
  p.y = .1 + (.35 + l * .5);
  vec3 side = normalize(cross(f, p - uEye));
  if (side.y < 0.) {
    side = -side;
  }
  p += side * position.y * mix(1.9, 4.2, l);
  vQ = vec2(l, position.y * 2.);
  vSeed = aShape.w;
  vC = (
    screenGlow(aPos + vec3(0., 4., 0.)) * .85 + vec3(.014, .017, .018)
      + vec3(.24, .012, .007) * exp(-l * 3.) * (1. + aState.x)
  ) * exp(-fogDepth(uEye, aPos)) * aState.y * smoothstep(1.5, .2, aState.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y, p.z, 1.);
}
`

export const mistFragment = /* glsl */ `
uniform sampler2D uNoise;
uniform float uTime;
varying vec2 vQ;
varying vec3 vC;
flat varying float vSeed;

void main() {
  vec2 q = vec2(vQ.x * .55 - uTime * .55, vQ.y * .16 + vSeed);
  float n = texture(uNoise, q).y * .7 + texture(uNoise, q * 2.3 + .3).x * .5;
  float e = max(1. - vQ.y * vQ.y, 0.);
  float a = smoothstep(0., .08, vQ.x) * (1. - vQ.x) * (1. - vQ.x) * e
    * smoothstep(.35, .8, n);
  gl_FragColor = vec4(vC * a, 0.);
}
`
