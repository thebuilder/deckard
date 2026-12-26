/*
 * The hero effect: an iris made of slides.
 *
 * Every tile is a capture of the example deck in one of the built-in themes.
 * The fragment shader maps the disc to log-polar coordinates, so each ring
 * holds the same number of slides and a slide keeps its proportions from the
 * pupil to the rim. The rings turn slowly, a slide now and then changes to the
 * next one, and the pupil follows the pointer. A color grade, amber at the pupil
 * and blue at the rim, holds the themes together as one iris.
 *
 * The tiles come from one atlas, written with the still image by
 * `pnpm --filter playground docs:previews`. This file has no imports, because
 * that script runs it in a page to draw the still.
 */

interface SlideIrisOptions {
  /** Columns in the atlas, one per theme. */
  columns: number
  /** Rows in the atlas, one per slide. */
  rows: number
}

interface SlideIris {
  destroy: () => void
  /** Aim the pupil. Both axes run -1 to 1, y up. */
  look: (x: number, y: number) => void
  /** Draw one frame at a time in seconds. */
  render: (seconds: number) => void
  resize: (pixels: number) => void
}

const vertexSource = `#version 300 es
in vec2 corner;
out vec2 at;
void main() {
  at = corner;
  gl_Position = vec4(corner, 0.0, 1.0);
}`

const fragmentSource = `#version 300 es
precision highp float;
precision highp sampler2DArray;

in vec2 at;
out vec4 color;

uniform sampler2DArray tiles;
uniform vec2 gaze;
uniform float dilate;
uniform float time;
uniform float pixel;
uniform float themes;
uniform float slides;

const float TAU = 6.28318530718;
const float PUPIL = 0.27;
const float SECTORS = 26.0;
const float RINGS = 10.0;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float wave(float angle, float seed) {
  return sin(angle * 3.0 + seed) * 0.5 + sin(angle * 7.0 - seed * 2.0) * 0.3
    + sin(angle * 13.0 + seed * 3.0) * 0.2;
}

void main() {
  // The rim holds still and the pupil moves, so the disc reads as a sphere.
  vec2 p = at - gaze * (1.0 - smoothstep(0.0, 1.0, length(at)));
  float r = length(p);
  float angle = atan(p.y, p.x);
  float edge = pixel * 1.5;

  float pupil = PUPIL * dilate;
  float rim = 0.985;
  float spread = clamp((r - pupil) / (rim - pupil), 0.0, 1.2);
  float depth = log(mix(PUPIL, 1.0, spread) / PUPIL) / log(1.0 / PUPIL) * RINGS;
  float ring = floor(depth);

  float turn = (mod(ring, 2.0) * 2.0 - 1.0) * (0.35 + 0.65 * hash(vec2(ring, 4.0)));
  float around = angle / TAU * SECTORS + turn * time * 0.05 + ring * 0.37;
  float sector = mod(floor(around), SECTORS);
  vec2 cell = vec2(ring, sector);
  float seed = hash(cell);

  // One slide in a while turns over to the next.
  float clock = time / (9.0 + seed * 14.0) + seed * 7.0;
  float turned = floor(clock);
  float flip = abs(cos(smoothstep(0.93, 1.0, fract(clock)) * TAU * 0.5));
  if (fract(clock) > 0.965) turned += 1.0;

  // Warm themes ring the pupil and cool ones fill the rest, with an uneven
  // line between them.
  float layer = (ring + 0.5) / RINGS;
  float hue = layer + wave((sector + 0.5) / SECTORS * TAU, 1.7) * 0.1
    + (hash(cell + 9.0) - 0.5) * 0.2;
  float theme = clamp(floor(hue * themes), 0.0, themes - 1.0);
  float slide = mod(floor(hash(cell + 3.0) * slides) + turned, slides);

  vec2 uv = vec2(1.0 - fract(around), fract(depth));
  uv.y = (uv.y - 0.5) / max(flip, 0.02) + 0.5;

  // Rounded tile with a gutter, in units of the tile height.
  float ratio = 16.0 / 9.0;
  vec2 box = abs(uv - 0.5) * vec2(ratio, 1.0) - vec2(ratio, 1.0) * 0.5 + 0.045 + 0.05;
  float gap = length(max(box, 0.0)) + min(max(box.x, box.y), 0.0) - 0.05;
  float unit = max(fwidth(depth), 1e-4);
  float tile = 1.0 - smoothstep(-unit * 0.5, unit * 0.5, gap);
  if (unit > 0.5) tile = 0.0;

  vec2 gx = vec2(unit * 0.7 / ratio, 0.0);
  vec2 gy = vec2(0.0, unit * 0.7);
  vec3 ink = textureGrad(tiles, vec3(uv.x, 1.0 - uv.y, slide * themes + theme), gx, gy).rgb;

  // An iris has one color that shifts from the pupil out.
  vec3 warm = vec3(1.0, 0.66, 0.3);
  vec3 cool = vec3(0.3, 0.72, 0.95);
  vec3 tint = mix(warm, cool, smoothstep(0.12, 0.5, spread + wave(angle, 1.7) * 0.12));
  float lum = dot(ink, vec3(0.3, 0.6, 0.1));
  ink = mix(ink, tint * (0.18 + 0.82 * lum), 0.45);

  // Light falls from the upper left, the upper lid shades the top, and the iris
  // darkens at the pupil and into the ring around its rim.
  float light = 0.88 + 0.22 * dot(at, normalize(vec2(-0.6, 0.8)));
  ink *= light * mix(0.18, 1.0, smoothstep(-0.02, 0.24, spread));
  ink *= 1.0 - 0.88 * smoothstep(0.8, 1.0, spread);
  ink *= mix(1.0, 0.6, smoothstep(0.45, 1.05, at.y));

  float body = step(0.0, depth) * step(ring, RINGS - 1.0) * tile;
  float inside = smoothstep(pupil - edge, pupil + edge, r);

  vec3 dark = vec3(0.024, 0.036, 0.066);
  vec3 seen = mix(dark, ink, body * inside);

  // Light on the cornea: a lamp at the upper left and its echo across from it.
  // It barely moves with the gaze, the way a reflection does.
  vec2 lamp = at - gaze * 0.4 - vec2(-0.15, 0.19);
  float spot = 1.0 - smoothstep(0.052, 0.08, length(lamp * vec2(1.0, 0.88)));
  float halo = exp(-dot(lamp, lamp) * 45.0);
  vec2 far = at - gaze * 0.4 - vec2(0.13, -0.16);
  float echo = 1.0 - smoothstep(0.012, 0.034, length(far));
  seen += vec3(0.45, 0.6, 0.8) * halo * 0.22;
  seen = mix(seen, vec3(0.96, 0.98, 1.0), max(spot * mix(0.78, 0.97, smoothstep(-0.08, 0.06, lamp.y)), echo * 0.4));

  float disc = 1.0 - smoothstep(rim - 0.025, rim, r);
  color = vec4(seen * disc, disc);
}`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type) as WebGLShader

  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  return shader
}

/* One layer per tile, so the small inner slides can use mipmaps without
 * picking up the slide next to them. */
function uploadTiles(
  gl: WebGL2RenderingContext,
  atlas: HTMLImageElement,
  { columns, rows }: SlideIrisOptions
) {
  const width = Math.floor(atlas.naturalWidth / columns)
  const height = Math.floor(atlas.naturalHeight / rows)
  const levels = Math.floor(Math.log2(Math.max(width, height))) + 1
  const cut = document.createElement("canvas")
  const pen = cut.getContext("2d") as CanvasRenderingContext2D

  cut.width = width
  cut.height = height
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture())
  gl.texStorage3D(
    gl.TEXTURE_2D_ARRAY,
    levels,
    gl.RGBA8,
    width,
    height,
    columns * rows
  )

  for (let index = 0; index < columns * rows; index += 1) {
    const x = (index % columns) * width
    const y = Math.floor(index / columns) * height

    pen.drawImage(atlas, x, y, width, height, 0, 0, width, height)
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      0,
      0,
      index,
      width,
      height,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      cut
    )
  }

  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(
    gl.TEXTURE_2D_ARRAY,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  )
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}

/** Returns null where WebGL 2 is missing or the shader does not link. */
export function createSlideIris(
  canvas: HTMLCanvasElement,
  atlas: HTMLImageElement,
  options: SlideIrisOptions
): SlideIris | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
  })

  if (!gl) {
    return null
  }

  const program = gl.createProgram()

  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource))
  gl.bindAttribLocation(program, 0, "corner")
  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null
  }

  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  )
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  uploadTiles(gl, atlas, options)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const gazeAt = uniform("gaze")
  const dilateAt = uniform("dilate")
  const timeAt = uniform("time")
  const pixelAt = uniform("pixel")

  gl.uniform1f(uniform("themes"), options.columns)
  gl.uniform1f(uniform("slides"), options.rows)

  let gazeX = 0
  let gazeY = 0

  return {
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
    look(x, y) {
      gazeX = x
      gazeY = y
    },
    render(seconds) {
      // The pupil opens and closes a little, the way one does in steady light.
      const breath =
        Math.sin(seconds * 0.45) * 0.6 + Math.sin(seconds * 0.83) * 0.4

      gl.uniform2f(gazeAt, gazeX * 0.11, gazeY * 0.11)
      gl.uniform1f(dilateAt, 1 + breath * 0.035)
      gl.uniform1f(timeAt, seconds)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    resize(pixels) {
      canvas.width = pixels
      canvas.height = pixels
      gl.viewport(0, 0, pixels, pixels)
      gl.uniform1f(pixelAt, 2 / pixels)
    },
  }
}
