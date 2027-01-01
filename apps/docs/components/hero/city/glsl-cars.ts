import { common, shadows } from "./glsl-common.ts"
import { streetGlsl } from "./street.ts"

/* Cars ride on aPos, turned by aTurn: heading, pitch and roll. aState: brake,
 * size, height, light from behind. */
export const carVertex = /* glsl */ `
${common}
attribute vec3 tone;
attribute vec2 kind;
attribute vec3 aPos;
attribute vec4 aTurn;
attribute vec4 aState;
attribute vec4 aShape;
attribute vec3 aPaint;
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;
varying float vOpen;
flat varying float vKind;
flat varying vec3 vTone;
flat varying vec4 vState;
flat varying float vHue;
flat varying vec2 vAhead;

vec3 ride(vec3 p) {
  float s = sin(aTurn.w);
  float c = cos(aTurn.w);
  p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  p.yz = vec2(p.y + p.z * aTurn.z, p.z - p.y * aTurn.z);
  return vec3(aTurn.x * p.z + aTurn.y * p.x, p.y, aTurn.y * p.z - aTurn.x * p.x);
}

void main() {
  vP = aPos + ride(position * aState.y);
  vN = ride(normal);
  vL = position;
  vOpen = kind.y;
  vKind = kind.x;
  vTone = kind.x < .5 ? tone * aPaint : tone;
  vState = aState;
  vHue = aShape.z;
  vAhead = aTurn.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, vP.y * uFlip, vP.z, 1.);
}
`

/* Clear coat over paint: it mirrors the hero screen, the sky and the wet
 * street, and takes light from the boards, the street lamps, the glow under the
 * car and the headlights of the next one. */
export const carFragment = /* glsl */ `
${common}
${shadows}
${streetGlsl}
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;
varying float vOpen;
flat varying float vKind;
flat varying vec3 vTone;
flat varying vec4 vState;
flat varying float vHue;
flat varying vec2 vAhead;

void main() {
  vec3 hue = mix(vec3(.10, .72, 1.), vec3(1., .50, .12), vHue);
  vec3 c;
  if (vKind > 2.5) {
    c = vKind < 3.5
      ? vec3(1., .97, .90) * 5.
      : vKind < 4.5
      ? vec3(1., .045, .03) * (2.2 + 3. * vState.x)
      : vKind < 5.5
      ? (vL.z > 2.1 && abs(vL.x) < .95 ? vec3(.85, .95, 1.) * 1.6 : hue * 1.5)
      : vec3(1., .74, .36) * 2.6;
#ifdef DAY
    c = c * .34 + .05;
#endif
    gl_FragColor = vec4(sane(fogged(c, vP), 60.), 1.);
    return;
  }
  vec3 v = normalize(eye() - vP);
  vec3 n = normalize(vN + vec3(0., 1e-4, 0.));
  v.y *= uFlip;
  if (dot(n, v) < 0.) {
    n = -n;
  }
  vec3 r = reflect(-v, n);
  vec3 d, s, l;
  bool glass = vKind > .5 && vKind < 1.5;
  bool trim = vKind > 1.5;
  float f = .045 + .955 * rest(max(dot(n, v), 0.), 4.6);
  float coat = trim ? .25 : 1.;
  vec3 tone = glass ? vec3(.010, .013, .015) : vTone;
  screenLight(vP, n, vec3(0., 1., 0.), r, trim ? 12. : 30., d, s);
  d = mix(vec3(dot(d, vec3(.3, .55, .15))), d, .8);
  /* What the coat sees: street below, dim walls around, the sky above the gap. */
  float up = smoothstep(-.06, .10, r.y);
  float gap = smoothstep(.30, .75, r.y);
#ifdef DAY
  float sun = max(dot(n, uSunDir), 0.);
  float lit = sunAt(vP + n * .1);
  sun *= lit;
  vec3 wall = vec3(.17, .20, .22);
  vec3 around = mix(
    vec3(.12, .13, .14) * (.5 + lit * .8),
    mix(wall, skyColor(vec3(r.x, max(r.y, .02), r.z)), gap),
    up
  );
  c = tone * (
    mix(vec3(.17, .18, .19), vec3(.33, .44, .58), n.y * .5 + .5) * vOpen
      + vec3(2.56, 2.36, 2.10) * sun
  ) + around * f * coat * vOpen * (glass ? 1.5 : 1.1)
    + vec3(2.6, 2.4, 2.1) * lit * coat * pow(max(dot(r, uSunDir), 0.), 220.) * 3.;
#else
  c = tone * mix(vec3(.020, .024, .027), vec3(.055, .074, .084), n.y * .5 + .5) * vOpen
    + mix(vec3(.004), mix(vec3(.010, .013, .015), vec3(.075, .095, .105), gap), up)
      * f * coat * 1.8 * vOpen;
  /* Lamps along the curb, as a warm line of light on either side. */
  vec2 st = street(vP.xz);
  c += (tone * .55 + f * coat * .25) * vec3(1., .60, .28) * lampPools(vec2(st.x, st.y))
    * max(n.y * .6 + .5, 0.) * .8;
  if (glass) {
    c += vec3(1., .62, .30) * .020 * smoothstep(.2, 1.2, vL.y);
  }
  s += trim ? vec3(0.) : heroMirror(vP, r, .05) * .9;
#endif
  float below = max(-n.y * .6 + .45, 0.) * smoothstep(.75, .0, vL.y) / (1. + vState.z);
  float behind = max(-dot(n.xz, vAhead), 0.) * vState.w;
  c += (tone + .03) * (hue * below * 1.5 + vec3(1., .96, .88) * behind * 2.2)
    * CAR_LIGHT;
  float lamp = lampShape(vP, l);
  c += tone * d * vOpen * SCREEN_GAIN * .9
    + s * f * coat * 2.2 * SPEC_GAIN * (.3 + .7 * vOpen)
    + lamp * (
      tone * max(dot(n, l), 0.) * 1.5
        + .3 * coat * pow(max(dot(r, l), 0.), 60.)
    );
  gl_FragColor = vec4(sane(fogged(c, vP), 60.), 1.);
}
`

/* Lamps of a car, both of one end in one quad. aAxis: half the way from lamp to
 * lamp, and 1 for the tail, which glows all along. aColor: light and the size
 * of the core. No core gets smaller than a pixel, it gets dimmer instead. */
export const lampVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec4 aAxis;
attribute vec4 aColor;
varying vec2 vQ;
varying vec3 vC;
flat varying vec3 vS;

void main() {
  vec4 q = viewMatrix * vec4(aPos.x, aPos.y * uFlip, aPos.z, 1.);
  vec2 a = (viewMatrix * vec4(aAxis.x, 0., aAxis.z, 0.)).xy;
  float l = max(length(a), 1e-3);
  a /= l;
  float px = -q.z * 2. / (projectionMatrix[1][1] * uRes.y);
  float core = max(aColor.w, px * .75);
  float wide = (1.5 + .10 * sqrt(-q.z)) * (aAxis.w > .5 ? .8 : 1.)
    * min(1., .4 + dot(aColor.rgb, vec3(.5)));
  vec2 o = vec2(position.x * 2. * (l + wide), position.y * 2. * wide);
  vQ = o;
  vS = vec3(l, core, aAxis.w > .5 ? -wide : wide);
  vC = aColor.rgb * exp(-fogDepth(eye(), aPos)) * CAR_LIGHT * (aColor.w * aColor.w)
    / (core * core) * (uFlip < 0. ? 2.8 : 1.);
  q.xy += a * o.x + vec2(-a.y, a.x) * o.y;
  q.z += .9;
  gl_Position = projectionMatrix * q;
}
`

export const lampFragment = /* glsl */ `
varying vec2 vQ;
varying vec3 vC;
flat varying vec3 vS;

void main() {
  float x = abs(vQ.x);
  float reach = abs(vS.z);
  bool tail = vS.z < 0.;
  float d = length(vec2(tail ? max(x - vS.x, 0.) : x - vS.x, vQ.y));
  float r = d / vS.y;
  float e = max(1. - d / reach, 0.);
  float a = (tail ? 1.5 : 7.) * exp(-r * r)
    + (tail ? .22 : .34) / (1. + r * r * .10) * e * e
    + (tail ? .07 : .09) * e * e * e;
  gl_FragColor = vec4(vC * a, 0.);
}
`

export const craftVertex = /* glsl */ `
${common}
attribute vec3 aPos;
attribute vec3 aDir;
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;

void main() {
  vL = position;
  vec3 f = aDir;
  vec3 s = normalize(cross(vec3(0., 1., 0.), f));
  vec3 u = cross(f, s);
  vP = aPos + s * position.x + u * position.y + f * position.z;
  vN = s * normal.x + u * normal.y + f * normal.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP.x, vP.y * uFlip, vP.z, 1.);
}
`

export const craftFragment = /* glsl */ `
${common}
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;

void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(eye() - vP);
  v.y *= uFlip;
  vec3 r = reflect(-v, n);
  vec3 d, s;
  screenLight(vP, n, vec3(0., -.2, 0.), r, 20., d, s);
  d = mix(vec3(dot(d, vec3(.3, .55, .15))), d, .8);
  float f = .05 + .95 * rest(max(dot(n, v), 0.), 4.);
#ifdef DAY
  vec3 c = vec3(.05, .06, .07) * (.7 + .6 * n.y) + skyColor(r) * f * .6;
#else
  vec3 c = vec3(.004) + skyColor(r) * f * 1.5;
#endif
  vec3 l;
  float lamp = lampShape(vP, l);
  c += d * .22 * SCREEN_GAIN + s * f * 2. * SCREEN_GAIN
    + lamp * (.16 * max(dot(n, l), 0.) + .5 * pow(max(dot(r, l), 0.), 30.));
  gl_FragColor = vec4(fogged(c, vP), 1.);
}
`
