import { common, shadows } from "./glsl-common.ts"

export const solidVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec3 aSize;
#ifdef TUBE
attribute vec4 aTurn;
uniform vec4 uCars[CARS];
varying float vHead;
#else
attribute vec2 aTurn;
attribute vec4 aMat;
#endif
/* Material and face size are constant over a face. Flat, because on sliver
 * triangles of thin pipes interpolation runs far outside the corner values. */
varying vec3 vP;
varying vec3 vN;
varying vec3 vT;
varying vec3 vB;
varying vec2 vUV;
varying vec2 vFace;
flat varying vec2 vHalf;
flat varying vec4 vMat;

void main() {
  vec3 l = position * aSize;
#ifdef TUBE
  vec3 h = vec3(aTurn.x, 0., aTurn.y);
  float ct = cos(aTurn.z);
  float st = sin(aTurn.z);
  vec3 up = vec3(0., ct, 0.) + h * st;
  vec3 right = h * ct - vec3(0., st, 0.);
  vec3 side = cross(right, up);
  vP = aPos + right * l.x + up * l.y + side * l.z;
  vN = normalize(right * normal.x + up * normal.y + side * normal.z);
  vB = up;
  vT = cross(vB, vN);
  vUV = vec2(uv.x * 3.14 * aSize.x, l.y);
  vFace = vec2(0., l.y);
  vHalf = vec2(999., aSize.y * .5);
  vMat = vec4(5., .3, 0., aTurn.w);
  /* Lamp posts catch the headlights of the cars that come towards them. */
  vHead = 0.;
  if (aSize.x < .25 && aPos.y < 3.) {
    for (int i = 0; i < CARS; i++) {
      vec2 o = aPos.xz - uCars[i].xy;
      float a = dot(o, uCars[i].zw);
      float side = length(o - uCars[i].zw * a);
      if (a > 2. && a < 45.) {
        vHead += length(uCars[i].zw) * exp(-side * side / (4. + a * a * .10))
          / (1. + a * a * .012);
      }
    }
  }
#else
  vec3 X = vec3(aTurn.x, 0., -aTurn.y);
  vec3 Z = vec3(aTurn.y, 0., aTurn.x);
  vP = aPos + X * l.x + vec3(0., l.y, 0.) + Z * l.z;
  vN = X * normal.x + vec3(0., normal.y, 0.) + Z * normal.z;
  vec3 a = abs(normal);
  vec2 f, hs;
  if (a.y > .5) {
    f = l.xz * vec2(1., -1.);
    hs = aSize.xz * .5;
    vT = X;
    vB = -Z;
    vMat = vec4(5., aMat.y, 0., aMat.w);
  } else if (a.x > .5) {
    f = vec2(-l.z * sign(normal.x), l.y);
    hs = aSize.zy * .5;
    vT = -Z * sign(normal.x);
    vB = vec3(0., 1., 0.);
    vMat = aMat;
  } else {
    f = vec2(l.x * sign(normal.z), l.y);
    hs = aSize.xy * .5;
    vT = X * sign(normal.z);
    vB = vec3(0., 1., 0.);
    vMat = aMat;
  }
  vFace = f;
  vHalf = hs;
  vUV = vec2(f.x, a.y > .5 ? f.y : vP.y)
    + vec2(floor(aMat.y * 61.) * 6.4 + a.x * 19.2, floor(aMat.y * 17.) * 3.2);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, vP.y * uFlip, vP.z, 1.);
}
`

export const solidFragment = /* glsl */ `
${common}
${shadows}
#ifdef TUBE
varying float vHead;
#endif
uniform highp sampler2DArray uSurface;
uniform highp sampler2DArray uWindows;
uniform vec3 uCoverPos[COVERS];
uniform vec3 uCoverHalf[COVERS];
varying vec3 vP;
varying vec3 vN;
varying vec3 vT;
varying vec3 vB;
varying vec2 vUV;
varying vec2 vFace;
flat varying vec2 vHalf;
flat varying vec4 vMat;

/* Ledges, piers and machines on the near block darken the wall they touch. */
float contact(vec3 p, vec3 n) {
  float open = 1.;
  for (int i = 0; i < COVERS; i++) {
    vec3 o = uCoverPos[i] - p;
    vec3 gap = abs(o) - uCoverHalf[i];
    if (max(gap.x, max(gap.y, gap.z)) > 5.) {
      continue;
    }
    vec3 q = clamp(-o, -uCoverHalf[i], uCoverHalf[i]) + o;
    float d = length(q);
    if (d > .03 && d < 5.) {
      open *= 1.
        - .62 * exp(-d * 1.25) * clamp(
          dot(n, normalize(o * .35 / length(o) + q / d)) * .8 + .35,
          0.,
          1.
        );
    }
  }
  return open;
}

void main() {
  vec3 flatN = normalize(vN);
  vec3 v = normalize(eye() - vP);
  v.y *= uFlip;
  vec3 uvl = vec3(vUV.x, -vUV.y, 0.) / 51.2;
  uvl.z = floor(vMat.x + .5);
  vec4 m = texture(uSurface, uvl);
  if (uFlip < 0.) {
    /* On the wet street only the broad shapes, the lit windows and the big
     * lights survive, so the mirror image skips the rest. */
    vec3 tone = CONCRETE * m.z * 1.8 * vMat.w;
    vec3 lit, unused, to;
    float once = 1.;
#ifdef DAY
    float s = max(dot(flatN, uSunDir), 0.);
    if (s > 0.) {
      s *= mix(1., sunOnce(vP + flatN * .3), smoothstep(-520., -440., vP.z));
    }
    vec3 c = tone * (
      mix(vec3(.20, .225, .24), vec3(.29, .44, .64), flatN.y * .5 + .5)
        * mix(.5, 1., smoothstep(-10., 90., vP.y))
        + vec3(2.56, 2.36, 2.10) * s * .8
    );
    c = mix(c, vec3(.05, .10, .16), m.w * .8);
#else
    vec3 c = tone * vec3(.030, .040, .046);
    if (vP.z > -97. && vP.x < -7.) {
      vec4 q = uKeyView * vec4(vP + flatN * .3, 1.);
      once = mix(
        .14, 1., texture(uKeyMap, q.xyz / q.w * .5 + .5 - vec3(0., 0., .0009))
      );
    }
#endif
    screenLight(vP, flatN, flatN, flatN, 1., lit, unused);
    vec3 w = vMat.z > 0. ? texture(uWindows, uvl).rgb : vec3(0.);
    float lamp = lampShape(vP, to);
    c += tone * (lit * once * SCREEN_GAIN + lamp * max(dot(flatN, to), 0.) * 1.5)
      + w * w * vMat.z * WINDOW_GAIN * (
        .1
          + 2.1 * smoothstep(
            .34, .72, texture(uNoise, vUV / 330. + vMat.yy * 7.).z
          )
      );
    gl_FragColor = vec4(fogged(c, vP), 1.);
    return;
  }
  vec2 nm = (m.xy * 255. - 128.) / 127.;
  vec2 e = max(vHalf - abs(vFace), 0.);
  vec2 px = fwidth(vFace) + 1e-4;
  vec2 bevel = (1. - smoothstep(vec2(.0), max(vec2(.22), px), e))
    * min(vec2(1.), vec2(.5) / px);
  float close = smoothstep(.45, .06, max(px.x, px.y));
  float upright = 1. - abs(flatN.y);
  float block = step(-97., vP.z) * step(vP.x, -7.);
  /* Rain has run down every wall for years: thin vertical streaks stain the
   * concrete and decide where it is wet. */
  float run = texture(uNoise, vec2(vUV.x / 9.7 + vMat.y, vUV.y / 170.)).w * .65
    + texture(uNoise, vec2(vUV.x / 31., vUV.y / 260. + vMat.y)).x * .5;
  float wash = smoothstep(.34, .74, run);
  float pores = texture(uNoise, vUV / 2.9).w;
  vec3 n = normalize(
    flatN
      + vT * (
        nm.x * .95 + sign(vFace.x) * bevel.x * .8
          + (pores - .5) * .22 * close
      ) + vB * (nm.y * .95 + sign(vFace.y) * bevel.y * .8)
  );
  vec4 big = texture(uNoise, vUV / 190. + vMat.y);
  vec4 fine = texture(uNoise, vUV * vec2(1. / 14., 1. / 46.) + vMat.yy * 3.);
  float wear = mix(.66, 1.2, big.x) * mix(.76, 1.16, fine.y)
    * mix(1., mix(1.12, .58, wash), upright * .85)
    * mix(1., .8 + .4 * pores, close);
  vec3 albedo = CONCRETE * mix(vec3(1.), STAIN, fine.x * upright) * m.z * 2. * vMat.w
    * wear + .07 * (bevel.x + bevel.y) * (1. - m.w) * (.5 + pores);
#ifdef DAY
  /* The wall behind the copy is fresher concrete, so dark type stays clear of
   * stains and openings. */
  float quiet = step(-56., vP.z) * step(.5, flatN.z) * smoothstep(46., 44., vP.y);
  albedo = mix(
    albedo,
    CONCRETE * vec3(.96, 1., 1.05)
      * (1.02 + .22 * (big.x + fine.y * .5 - .75)),
    quiet * .72
  );
  m.w *= 1. - quiet * .9;
#endif
  float glass = m.w * smoothstep(6., 1., px.x * 5.);
  float facing = max(dot(n, v), 0.);
  float open = block > 0. ? contact(vP, flatN) : 1.;
  vec3 color, l;
  float covered;
#ifdef DAY
  float s = max(dot(n, uSunDir), 0.);
  if (dot(flatN, uSunDir) <= 0.) {
    s = 0.;
  }
  /* The far end of the canyon lies open to the sun. */
  if (s > 0.) {
    s *= mix(1., sunAt(vP + flatN * .12), smoothstep(-520., -440., vP.z));
  }
  if (vP.z < -120.) {
    s *= mix(
      .5,
      1.,
      smoothstep(.40, .56, texture(uNoise, vP.xz / 1500. + uTime * .0018).x)
    );
  }
  float low = smoothstep(-10., 90., vP.y);
  vec3 sky = mix(vec3(.20, .225, .24), vec3(.29, .44, .64), n.y * .5 + .5)
    * mix(.5, 1., low);
  color = albedo * (sky * open + vec3(2.56, 2.36, 2.10) * s);
  vec3 mirrored = skyColor(normalize(reflect(-v, n) + vec3(0., .08, 0.)));
  color = mix(
    color,
    vec3(.012, .018, .024)
      + mirrored * (.16 + .7 * rest(facing, 4.)) * mix(.45, 1., low),
    glass
  );
#else
  float low = exp(-max(vP.y, 0.) / 34.);
  vec3 sky = mix(vec3(.020, .029, .035), vec3(.030, .044, .053), n.y * .5 + .5)
    + vec3(.050, .050, .046) * low * (.5 - .5 * n.y);
  color = albedo * sky * open;
#endif
  float top = smoothstep(.5, .9, flatN.y);
  float pool = top * smoothstep(.42, .58, big.y * .6 + fine.w * .4);
  float wet = max(max(top * (.35 + .65 * pool), glass), upright * (.18 + .82 * wash));
  vec3 r = reflect(-v, normalize(mix(flatN, n, mix(.55, .3 - .26 * pool, top))));
  vec3 diffuse, spec;
  screenLight(vP, n, flatN, r, mix(18., 60., glass), diffuse, spec);
  float fresnel = .04 + .96 * rest(max(dot(flatN, v), 0.), 4.);
#ifndef DAY
  /* The hero screen is a broad source, so what it throws on the near block has
   * wide, soft edges. */
  float key = shadowAt(uKeyMap, uKeyView, vP + flatN * .25, 15., .0009, covered);
  key = mix(1., key, covered);
  float reach = mix(
    1.,
    mix(.30, 1.5, smoothstep(-6., 47., vP.y))
      * mix(.55, 1.25, smoothstep(-50., -95., vP.z)),
    block * upright
  );
  diffuse *= mix(.14, 1., key) * reach * mix(.6, 1., open) * open;
  spec *= key;
  diffuse = mix(vec3(dot(diffuse, vec3(.3, .55, .15))), diffuse, .74);
  float gloss = mix(
    mix(.10, .035, max(wash * upright, glass)), mix(.09, .012, pool), top
  );
  if (key > .01) {
    spec += heroMirror(vP, r, gloss) * key * 1.5 * mix(.25 + .75 * wash, 1., top);
  }
#endif
  color += albedo * diffuse * SCREEN_GAIN + spec * wet * fresnel * SPEC_GAIN;
  float lamp = lampShape(vP, l);
  float guard = vP.z > -56. && flatN.z > .5 ? .10 : 1.;
  if (lamp > .0005) {
    float glint = pow(
      max(
        dot(
          reflect(
            -l, normalize(n + (vec3(pores, fine.w, big.w) - .5) * .5)
          ),
          v
        ),
        0.
      ),
      60.
    );
    color += (albedo * max(dot(n, l), 0.) * 1.5 + wet * glint * 2.6) * lamp * guard
      * vec3(1., .97, .92);
  }
#ifdef TUBE
  color += albedo * vec3(1., .96, .88) * vHead * smoothstep(5., .5, vP.y) * 2.
    * CAR_LIGHT;
#endif
  /* No lit windows behind the copy. */
  if (vMat.z > 0.) {
    vec3 w = texture(uWindows, uvl).rgb
      * (1. - step(-56., vP.z) * step(.5, flatN.z) * step(vP.x, -18.));
    float district = texture(uNoise, vUV / 330. + vMat.yy * 7.).z;
    color += w * w * vMat.z * WINDOW_GAIN * (.1 + 2.1 * smoothstep(.34, .72, district));
  }
  gl_FragColor = vec4(fogged(color, vP), 1.);
}
`

export const shadowFragment = /* glsl */ `
void main() {
  gl_FragColor = vec4(1.);
}
`
