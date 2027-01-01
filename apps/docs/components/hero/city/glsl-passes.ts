import { common, sane, shadows } from "./glsl-common.ts"

export const screenTriangle = /* glsl */ `
varying vec2 vUV;

void main() {
  vUV = position.xy + .5;
  gl_Position = vec4(position.xy * 2., 0., 1.);
}
`

/* Light scattered by haze between the eye and whatever is behind: screens, sun
 * shafts and the lamp. Alpha is distance. */
export const hazeFragment = /* glsl */ `
${common}
${shadows}
uniform sampler2D uDepth;
uniform mat4 uInverse;
varying vec2 vUV;

void main() {
  float z = texture(uDepth, vUV).r;
  vec4 q = uInverse * vec4(vUV * 2. - 1., z * 2. - 1., 1.);
  vec3 ray = q.xyz / q.w - uEye;
  float dist = length(ray);
  vec3 d = ray / dist;
  float end = min(dist, 680.);
  float j = ign(gl_FragCoord.xy);
  vec3 sum = vec3(0.);
  float prev = 0.;
  float depth = 0.;
  for (int i = 0; i < 12; i++) {
    float t = pow((float(i) + 1.) / 12., 1.7) * end;
    float s = mix(prev, t, j);
    float gap = t - prev;
    prev = t;
    vec3 p = uEye + d * s;
    float rho = density(p.y);
    depth += rho * gap;
    float wisp = .55
      + .9 * texture(
        uNoise,
        p.xz / 170. + vec2(p.y / 90., 0.)
          + uTime * vec2(.006, .003)
      ).x;
#ifdef DAY
    vec3 c = vec3(1., .95, .86) * (sunOnce(p) - .5) * .16 + screenGlow(p) * HAZE_GAIN;
#else
    vec3 c = screenGlow(p) * HAZE_GAIN;
#endif
    sum += c * rho * wisp * gap * exp(-depth);
  }
  vec3 co = uEye - uLampPos;
  float k = .9952;
  float dv = dot(d, uLampDir);
  float dc = dot(co, uLampDir);
  float a = dv * dv - k;
  float b = dv * dc - k * dot(d, co);
  float c = dc * dc - k * dot(co, co);
  float D = b * b - a * c;
  if (D > 0. && uLamp > 0.) {
    float r = sqrt(D);
    float t0 = (-b - r) / a;
    float t1 = (-b + r) / a;
    float lo = min(t0, t1);
    float hi = max(t0, t1);
    if (a > 0.) {
      lo = hi;
      hi = 1e4;
    }
    lo = max(lo, 0.);
    hi = min(hi, min(dist, 600.));
    if (hi > lo && dc + dv * (lo + hi) * .5 > 0.) {
      for (int i = 0; i < 6; i++) {
        float u = (float(i) + j) / 6.;
        float s = lo + (hi - lo) * u * u;
        float ds = (hi - lo) * 2. * u / 6.;
        vec3 v = uEye + d * s - uLampPos;
        float l = length(v);
        float ang = acos(clamp(dot(v / l, uLampDir), -1., 1.)) / .0693;
        sum += vec3(1., .96, .90) * uLamp * smoothstep(1.25, .1, ang)
          * smoothstep(45., 120., dist) * ds * LAMP_HAZE / (260. + l * l * .5)
          * exp(-l * .0022) * smoothstep(8., 70., l);
      }
    }
  }
  gl_FragColor = vec4(sum, dist);
}
`

/* Evens out the noise of the haze without carrying it across edges in depth. */
export const softFragment = /* glsl */ `
uniform sampler2D uHaze;
uniform vec2 uHazeRes;
varying vec2 vUV;

void main() {
  vec2 px = 1. / uHazeRes;
  float d = max(texture(uHaze, vUV).a, 1.);
  vec3 sum = vec3(0.);
  float total = 0.;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec4 s = texture(uHaze, vUV + vec2(x, y) * px);
      float w = exp(-float(x * x + y * y) * .7) / (.03 + abs(s.a / d - 1.));
      sum += s.rgb * w;
      total += w;
    }
  }
  gl_FragColor = vec4(sum / total, d);
}
`

export const bloomFragment = /* glsl */ `
${sane}
uniform sampler2D uMain;
uniform sampler2D uHaze;
uniform vec2 uTexel;
varying vec2 vUV;

void main() {
  vec3 s = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec2 o = (vec2(i & 1, i >> 1) - .5) * 2. * uTexel;
    vec3 c = sane(texture(uMain, vUV + o).rgb, 6.);
    s += c / (1. + max(c.r, max(c.g, c.b)));
  }
  s *= .25;
  s = s / max(1. - max(s.r, max(s.g, s.b)), .1);
  gl_FragColor = vec4(s + texture(uHaze, vUV).rgb, 1.);
}
`

/* The glow of the lens: five sizes of blur, joined once at low resolution. */
export const wideFragment = /* glsl */ `
uniform sampler2D uBloom;
varying vec2 vUV;

vec3 wide(float lod) {
  vec3 t = vec3(.5 * exp2(lod) / vec2(textureSize(uBloom, 0)), 0.);
  vec2 o = vec2(t.x, -t.y);
  return (
    textureLod(uBloom, vUV + t.xy, lod).rgb
      + textureLod(uBloom, vUV - t.xy, lod).rgb
      + textureLod(uBloom, vUV + o, lod).rgb
      + textureLod(uBloom, vUV - o, lod).rgb
  ) * .25;
}

void main() {
  gl_FragColor = vec4(
    wide(1.) * .30 + wide(2.) * .26 + wide(3.) * .22 + wide(4.) * .14
      + wide(5.) * .08,
    1.
  );
}
`

/* Draws the mirror image out upwards and down, as a wet rough street does. */
export const streakFragment = /* glsl */ `
uniform sampler2D uMirror;
varying vec2 vUV;

${sane}
void main() {
  vec3 sum = vec3(0.);
  float total = 0.;
  for (int i = -7; i <= 7; i++) {
    float t = float(i) / 7.;
    float o = t * (.35 + .65 * abs(t)) * .17;
    float w = exp(-abs(t) * 2.3);
    sum += sane(textureLod(uMirror, vUV + vec2(0., o), 2. + abs(t)).rgb, 24.) * w;
    total += w;
  }
  gl_FragColor = vec4(sum / total, 1.);
}
`

/* Joins the image, adds the glow of the lens, maps to display range and lets
 * the lower edge settle into the page color. */
export const finalFragment = /* glsl */ `
${sane}
uniform sampler2D uMain;
uniform sampler2D uSoft;
uniform sampler2D uWide;
uniform sampler2D uDepth;
uniform mat4 uInverse;
uniform vec3 uEye;
uniform vec2 uHazeRes;
uniform float uTime;
uniform vec3 uPage;
uniform float uSettle;
uniform vec2 uPause;
varying vec2 vUV;

vec3 curve(vec3 x) {
  float p = max(x.r, max(x.g, x.b));
  const float a = .70;
  const float d = .30;
  if (p < a) {
    return x;
  }
  float q = 1. - d * d / (p + d - a);
  vec3 c = x * q / p;
  return mix(c, vec3(q), 1. - 1. / (.10 * (p - q) + 1.));
}

void main() {
  float z = texture(uDepth, vUV).r;
  vec4 q = uInverse * vec4(vUV * 2. - 1., z * 2. - 1., 1.);
  float dist = length(q.xyz / q.w - uEye);
  vec2 g = vUV * uHazeRes - .5;
  vec2 f = fract(g);
  vec2 base = (floor(g) + .5) / uHazeRes;
  vec3 haze = vec3(0.);
  float total = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1);
    vec2 m = mix(1. - f, f, o);
    vec4 s = texture(uSoft, base + o / uHazeRes);
    float w = (m.x * m.y + .02) / (.03 + abs(s.a / max(dist, 1.) - 1.));
    haze += s.rgb * w;
    total += w;
  }
  /* Alpha says how much of the glow in the air may lie over a pixel, so that
   * screens keep their contrast. */
  vec4 seen = texture(uMain, vUV);
  vec3 c = sane(seen.rgb, 64.) + haze / total * min(seen.a, 1.);
  vec2 t = .5 / vec2(textureSize(uWide, 0));
  vec2 u = vec2(t.x, -t.y);
  c = mix(
    c,
    (
      texture(uWide, vUV + t).rgb + texture(uWide, vUV - t).rgb
        + texture(uWide, vUV + u).rgb + texture(uWide, vUV - u).rgb
    ) * .25,
    BLOOM * mix(.25, 1., min(seen.a, 1.))
  );
  vec2 e = vUV - .5;
  c *= 1. - dot(e, e) * VIGNETTE;
  c = curve(c * EXPOSURE);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c = mix(c, uPage, smoothstep(SETTLE * uSettle, 0., vUV.y));
  /* Lights that pass behind the Pause button, in the corner, stay dim. */
  vec2 b = vec2(1. - vUV.x, vUV.y) * uPause - 38.;
  c = mix(c, uPage, PAUSE * smoothstep(74., 14., length(b)));
  float grain = fract(
    52.9829189 * fract(
      dot(
        gl_FragCoord.xy + fract(uTime * 7.13) * 91.,
        vec2(.06711056, .00583715)
      )
    )
  ) - .5;
  gl_FragColor = vec4(c + grain * GRAIN * smoothstep(0., .04, vUV.y), 1.);
}
`
