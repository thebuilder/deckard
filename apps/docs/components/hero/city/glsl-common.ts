/* A bad pixel would spread through the mirror and the bloom, so their readers
 * drop what is not a number. */
export const sane = /* glsl */ `
vec3 sane(vec3 c, float top) {
  return any(isnan(c)) || any(isinf(c)) ? vec3(0.) : clamp(c, 0., top);
}
`

/* Shared by every material: atmosphere, screen light, lamp and sun. World
 * space, metres. */
export const common = /* glsl */ `
#define LIGHTS 10
uniform vec3 uEye;
uniform float uFlip;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uLightPos[LIGHTS];
uniform vec3 uLightColor[LIGHTS];
uniform highp sampler3D uVol0;
uniform highp sampler3D uVol1;
uniform highp sampler3D uVol2;
uniform vec3 uVolMin;
uniform vec3 uVolSize;
uniform sampler2D uNoise;
uniform vec3 uLampPos;
uniform vec3 uLampDir;
uniform float uLamp;
uniform vec3 uSunDir;

${sane}
/* 1 - x raised to k. x is a cosine that rounding can lift past 1, where pow
 * would give no number. */
float rest(float x, float k) {
  return pow(clamp(1. - x, 0., 1.), k);
}

vec3 eye() {
  return vec3(uEye.x, uEye.y * uFlip, uEye.z);
}

float fogDepth(vec3 from, vec3 to) {
  float a = abs(from.y);
  float b = abs(to.y);
  float d = max(distance(from, to) - FOG_START, 0.);
  float dy = b - a;
  float avg = abs(dy) < .5
    ? exp(-a / FOG_H)
    : (exp(-a / FOG_H) - exp(-b / FOG_H)) * FOG_H / dy;
  return d * (FOG_LOW * avg + FOG_BASE);
}

float density(float y) {
  return FOG_LOW * exp(-max(y, 0.) / FOG_H) + FOG_BASE;
}

vec3 skyColor(vec3 d) {
#ifdef DAY
  /* Clear morning: the sun stands behind the viewer, so the blue ahead is at
   * its deepest. */
  vec3 c = mix(vec3(.64, .81, .93), vec3(.095, .30, .62), smoothstep(-.02, .36, d.y));
  return mix(c, vec3(.88, .91, .91), .4 * exp(-max(d.y, 0.) * 14.));
#else
  return mix(
    vec3(.027, .041, .050),
    vec3(.0050, .0088, .0115),
    smoothstep(-.05, .36, d.y)
  )
    + vec3(.060, .074, .078)
      * pow(max(dot(d, vec3(-.02, .07, -.9973)), 0.), 34.);
#endif
}

vec3 fogged(vec3 c, vec3 p, float much) {
  vec3 e = eye();
  float t = exp(-fogDepth(e, p) * much);
  vec3 d = normalize(p - e);
  d.y *= uFlip;
  d.y = max(d.y, -.02);
  return c * t + skyColor(d) * (1. - t);
}

vec3 fogged(vec3 c, vec3 p) {
  return fogged(c, p, 1.);
}

vec4 volumeCoord(vec3 p) {
  vec3 t = (p - uVolMin) / uVolSize;
  vec3 e = smoothstep(vec3(0.), vec3(.04), t) * smoothstep(vec3(0.), vec3(.04), 1. - t);
  return vec4(t, e.x * e.z * smoothstep(1.02, .9, t.y));
}

vec3 screenGlow(vec3 p) {
  vec4 t = volumeCoord(p);
  if (t.w <= 0.) {
    return vec3(0.);
  }
  vec4 a = texture(uVol0, t.xyz);
  vec4 b = texture(uVol1, t.xyz);
  vec4 c = texture(uVol2, t.xyz);
  return t.w * (
    uLightColor[0] * a.x + uLightColor[1] * a.y + uLightColor[2] * a.z
      + uLightColor[3] * a.w + uLightColor[4] * b.x + uLightColor[5] * b.y
      + uLightColor[6] * b.z + uLightColor[7] * b.w + uLightColor[8] * c.x
      + uLightColor[9] * c.y
  );
}

/* Diffuse and glossy light from the screens on a surface. */
void screenLight(
  vec3 p,
  vec3 n,
  vec3 flatN,
  vec3 r,
  float gloss,
  out vec3 diffuse,
  out vec3 spec
) {
  diffuse = vec3(0.);
  spec = vec3(0.);
  vec4 t = volumeCoord(p + flatN * 7.);
  if (t.w <= 0.) {
    return;
  }
  vec4 w[3];
  w[0] = texture(uVol0, t.xyz);
  w[1] = texture(uVol1, t.xyz);
  w[2] = texture(uVol2, t.xyz);
  for (int i = 0; i < LIGHTS; i++) {
    float a = w[i >> 2][i & 3];
    if (a < .0008) {
      continue;
    }
    vec3 l = normalize(uLightPos[i] - p);
    diffuse += uLightColor[i] * a * clamp(dot(n, l) * .92 + .08, 0., 1.);
    spec += uLightColor[i] * a * pow(max(dot(r, l), 0.), gloss);
  }
  diffuse *= t.w;
  spec *= t.w;
}

float lampShape(vec3 p, out vec3 l) {
  vec3 v = p - uLampPos;
  float d = length(v);
  l = -v / d;
  float c = dot(-l, uLampDir);
  float a = acos(clamp(c, -1., 1.)) / .092;
  float s = smoothstep(1., .58, a) * (.72 + .28 * smoothstep(.8, .1, a))
    + .035 * exp(-a * a * .4);
  return uLamp * s / (1. + d * d / 90000.);
}

/* What a glossy surface sees of the hero screen: the reflected ray meets the
 * slide, blurred by roughness and distance. uHeroShow holds the old slide, the
 * new slide, how far the change is, and the brightness. */
uniform highp sampler2DArray uSlides;
uniform vec3 uHeroPos;
uniform vec3 uHeroX;
uniform vec3 uHeroN;
uniform vec2 uHeroHalf;
uniform vec4 uHeroShow;

vec3 heroMirror(vec3 p, vec3 r, float rough) {
  float dn = dot(r, uHeroN);
  float away = dot(p - uHeroPos, uHeroN);
  if (dn > -.01 || away < .5) {
    return vec3(0.);
  }
  float t = -away / dn;
  vec3 q = p + r * t - uHeroPos;
  vec2 h = vec2(dot(q, uHeroX), q.y);
  float blur = rough * t + .6;
  vec2 e = uHeroHalf - abs(h);
  vec2 m = smoothstep(vec2(-blur), vec2(blur), e);
  if (m.x * m.y <= 0.) {
    return vec3(0.);
  }
  vec2 uv = clamp(vec2(.5) + vec2(.5, -.5) * h / uHeroHalf, .02, .98);
  float lod = clamp(log2(blur * 9.), 1., 8.);
  return mix(
    textureLod(uSlides, vec3(uv, uHeroShow.x), lod).rgb,
    textureLod(uSlides, vec3(uv, uHeroShow.y), lod).rgb,
    uHeroShow.z
  ) * uHeroShow.w * m.x * m.y;
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}
`

/* Static shadow maps. uKeyMap is fine and covers the near block: the sun by
 * day, the hero screen by night. */
export const shadows = /* glsl */ `
uniform highp sampler2DShadow uKeyMap;
uniform mat4 uKeyView;
const vec2 DISC[9] = vec2[9](
  vec2(0., 0.),
  vec2(.95, .1),
  vec2(.55, .78),
  vec2(-.2, .92),
  vec2(-.8, .5),
  vec2(-.9, -.3),
  vec2(-.35, -.85),
  vec2(.35, -.5),
  vec2(.85, -.6)
);

float shadowAt(
  highp sampler2DShadow map,
  mat4 view,
  vec3 p,
  float spread,
  float bias,
  out float covered
) {
  vec4 q = view * vec4(p, 1.);
  vec3 s = q.xyz / q.w * .5 + .5;
  vec2 e = smoothstep(vec2(0.), vec2(.03), s.xy)
    * smoothstep(vec2(0.), vec2(.03), 1. - s.xy);
  covered = q.w > 0. && s.z > 0. && s.z < 1. ? e.x * e.y : 0.;
  if (covered <= 0.) {
    return 1.;
  }
  float v = 0.;
  float j = spread > 4. ? ign(gl_FragCoord.xy) * 6.283 : 0.;
  mat2 turn = mat2(cos(j), sin(j), -sin(j), cos(j));
  for (int i = 0; i < 9; i++) {
    v += texture(map, vec3(s.xy + turn * DISC[i] * spread / 2048., s.z - bias));
  }
  return v / 9.;
}
#ifdef DAY
uniform highp sampler2DShadow uSunMap;
uniform mat4 uSunView;

float sunOnce(vec3 p) {
  vec3 s = (uSunView * vec4(p, 1.)).xyz * .5 + .5;
  return any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))
    ? 1.
    : texture(uSunMap, vec3(s.xy, s.z - .0012));
}

float sunAt(vec3 p) {
  float near, far;
  float a = shadowAt(uKeyMap, uKeyView, p, 1.7, .0006, near);
  if (near >= 1.) {
    return a;
  }
  return mix(shadowAt(uSunMap, uSunView, p, 1.3, .0012, far), a, near);
}
#endif
`
