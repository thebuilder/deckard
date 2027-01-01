/*
 * The shader field a theme can paint behind a slide, and the one loop that
 * drives every canvas on the page.
 *
 * Freezing is not stopping the loop. A frozen field draws once at a fixed time
 * and then holds, so a screenshot, a contact sheet, and a PDF page of the same
 * slide are the same image. A field that stopped on whatever frame it reached
 * would be a different image every run.
 */

import type { SlideMotionField } from "../types/slides"

export interface MotionFieldOptions {
  field: SlideMotionField
  frozen: boolean
}

export interface MotionFieldHandle {
  /** Re-read the tokens and repaint, which is what a color mode flip needs. */
  refresh: (options: MotionFieldOptions) => void
  stop: () => void
}

/** What the canvas element reports, so a test and a theme can both read it. */
type MotionFieldState = "frozen" | "running" | "unavailable"

const motionFieldAttribute = "data-slide-motion"
const motionFieldStateAttribute = "data-slide-motion-state"

const colorTokens = [
  "--slide-motion-color-1",
  "--slide-motion-color-2",
  "--slide-motion-color-3",
  "--slide-motion-color-4",
  "--slide-motion-color-5",
]
// A theme has to declare these. A color after them repeats the one before it.
const requiredColors = 3
const speedToken = "--slide-motion-speed"

// The template's range. Below the floor the field reads as stalled, above the
// ceiling the light strobes.
const slowest = 0.2
const fastest = 2.5
const defaultSpeed = 1

// Eight seconds in, where the field has settled. Every frozen draw uses it, so
// every capture of a slide is the same picture.
const frozenSeconds = 8

// The backing store as a fraction of the CSS size in each axis. A field is a
// gradient, so it survives the upscale. Half is what the source template uses.
// The aurora costs the most per pixel and is the softest, so it goes lower.
const resolutionScales: Record<SlideMotionField, number> = {
  aurora: 1 / 3,
  wash: 0.5,
  waves: 0.5,
}
const smallestSide = 2

const fieldPrograms: Record<SlideMotionField, number> = {
  aurora: 0,
  wash: 2,
  waves: 1,
}

const vertexSource = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`

// u_v selects the program: a soft curtain of light rising from the bottom edge,
// an undulating horizontal band, or a soft fbm wash with a dither. The last two
// come from the source template and vignette toward the edges.
//
// aurora() warps the canvas twice through slow noise, then lights it from the
// bottom edge, highest toward the right. The mix is done in linear color. Over a
// dark ground the light adds up. Over a light one there is nothing left to add,
// so it tints instead. Its clock is offset so the frozen frame lands on a settled
// shape. The noise hashes integers, so every GPU draws the same shapes.
const fragmentSource = `#version 300 es
precision highp float; precision highp int;
uniform vec2 u_res; uniform float u_t; uniform vec3 u_c1,u_c2,u_c3,u_c4,u_c5; uniform int u_v;
out vec4 o;
float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x), mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0,a=0.5; for(int k=0;k<5;k++){ s+=a*nz(p); p*=2.03; a*=0.5; } return s; }
vec3 gr(ivec3 i){ uvec3 v=uvec3(i)*1664525u+1013904223u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y;
  return vec3(v)/2147483648.0-1.0; }
float gn(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p), u=f*f*f*(f*(f*6.0-15.0)+10.0); ivec2 e=ivec2(0,1); vec2 d=vec2(0.,1.);
  return 0.9*mix(
    mix(mix(dot(gr(i),f),dot(gr(i+e.yxx),f-d.yxx),u.x),
        mix(dot(gr(i+e.xyx),f-d.xyx),dot(gr(i+e.yyx),f-d.yyx),u.x),u.y),
    mix(mix(dot(gr(i+e.xxy),f-d.xxy),dot(gr(i+e.yxy),f-d.yxy),u.x),
        mix(dot(gr(i+e.xyy),f-d.xyy),dot(gr(i+e.yyy),f-d.yyy),u.x),u.y),u.z); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
vec3 aurora(vec2 uv, float s){
  float t=49.608+s*0.5, w=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*w,uv.y)*1.3;
  vec2 a=vec2(gn(vec3(p*0.55,t*0.11)),gn(vec3(p*0.55+vec2(5.2,1.3),t*0.11)));
  vec2 q=p+1.32*a;
  vec2 b=vec2(gn(vec3(q*0.8+vec2(1.7,9.2),t*0.14)),gn(vec3(q*0.8+vec2(8.3,2.8),t*0.14)));
  vec2 r=q+0.77*b;
  float crest=0.56*(0.8+0.7*gn(vec3(r.x*0.4,t*0.07,3.1)));
  float pool=mix(1.0-smoothstep(0.288,1.728,abs(r.x/(0.65*w)-0.7)),1.0,0.5);
  float y=max(uv.y+1.1*(a.y*0.25+b.y*0.12),0.0);
  float body=pow(smoothstep(0.0,1.0,1.0-y/(1.25*crest*mix(0.45,1.0,pool))),1.85);
  float dens=smoothstep(0.0,1.0,0.5+0.55*gn(vec3(r*0.6,t*0.1+11.0)));
  float light=body*pool*pool*(0.3+0.95*dens);
  float k=clamp(0.1+(y/crest)*0.5+(dens-0.5)*0.7+b.x*0.6+a.x*0.4,0.0,1.0)*3.0;
  vec3 c=mix(mix(mix(lin(u_c2),lin(u_c3),smoothstep(0.0,1.0,k)),lin(u_c4),smoothstep(1.0,2.0,k)),lin(u_c5),smoothstep(2.0,3.0,k));
  vec3 ground=lin(u_c1);
  vec3 lit=ground+(1.0-ground)*(1.0-exp(-c*light*1.3));
  vec3 tinted=mix(ground,c,1.0-exp(-light*2.6));
  vec3 col=pow(mix(lit,tinted,smoothstep(0.3,0.6,dot(ground,vec3(0.2126,0.7152,0.0722)))),vec3(1.0/2.2));
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5;
  return col+n/255.0;
}
void main(){
  vec2 uv = gl_FragCoord.xy/u_res;
  vec2 p = uv; p.x *= u_res.x/u_res.y;
  float t = u_t;
  vec3 col;
  if(u_v==0){
    o = vec4(aurora(uv,t),1.0);
    return;
  } else if(u_v==1){
    float a = sin(p.x*2.2 + t*0.22) + sin(p.x*3.7 - t*0.15)*0.6;
    float m = smoothstep(0.38,0.0,abs(p.y-0.5-a*0.08));
    float f = fbm(p*2.2 + vec2(-t*0.05,t*0.03));
    col = mix(u_c1,u_c2,m*0.85 + f*0.18);
    col = mix(col,u_c3,smoothstep(0.22,0.0,abs(p.y-0.72-a*0.05))*0.5);
  } else {
    float f = fbm(p*3.0 + vec2(t*0.04,t*0.02));
    col = mix(u_c1,u_c2,smoothstep(0.32,0.78,f));
    col = mix(col,u_c3,smoothstep(0.62,0.98,f)*0.7);
    col += hs(floor(gl_FragCoord.xy*0.5))*0.035;
  }
  col *= mix(0.84,1.0,smoothstep(1.25,0.25,length(uv-0.5)));
  o = vec4(col,1.0);
}`

// One triangle large enough to cover the viewport, which is one draw call and
// no index buffer.
const coverVertices = new Float32Array([-1, -1, 3, -1, -1, 3])

interface FieldUniforms {
  colors: [WebGLUniformLocation | null, ...(WebGLUniformLocation | null)[]]
  program: WebGLUniformLocation | null
  resolution: WebGLUniformLocation | null
  time: WebGLUniformLocation | null
}

interface Field {
  canvas: HTMLCanvasElement
  colors: number[]
  drawn: boolean
  frozen: boolean
  gl: WebGL2RenderingContext
  height: number
  program: SlideMotionField
  speed: number
  uniforms: FieldUniforms
  width: number
}

const fields = new Set<Field>()
let animationFrame = 0
let startedAt = 0
let rootObserver: MutationObserver | null = null

/*
 * The browser is the only thing that knows what oklch(), color-mix(), and a
 * named color come out as, so a 1x1 context does the reading. The cache is keyed
 * by the declaration, so a color mode flip parses each color once for the whole page.
 */
const parsedColors = new Map<string, number[] | null>()
let colorProbe: CanvasRenderingContext2D | null | undefined

function probeContext() {
  if (colorProbe === undefined) {
    colorProbe = document.createElement("canvas").getContext("2d", {
      willReadFrequently: true,
    })
  }

  return colorProbe
}

function assign(
  probe: CanvasRenderingContext2D,
  from: string,
  value: string
): string {
  probe.fillStyle = from
  probe.fillStyle = value

  return String(probe.fillStyle)
}

function parseColor(declaration: string): number[] | null {
  const value = declaration.trim()

  if (value.length === 0) {
    return null
  }

  const cached = parsedColors.get(value)

  if (cached !== undefined) {
    return cached
  }

  const probe = probeContext()
  let parsed: number[] | null = null

  // A declaration the browser rejects leaves fillStyle where it was, so two
  // different starting values agree only when the value itself was understood.
  if (
    probe &&
    assign(probe, "#000000", value) === assign(probe, "#ffffff", value)
  ) {
    probe.clearRect(0, 0, 1, 1)
    probe.fillRect(0, 0, 1, 1)
    const pixel = probe.getImageData(0, 0, 1, 1).data

    parsed = [pixel[0] / 255, pixel[1] / 255, pixel[2] / 255]
  }

  parsedColors.set(value, parsed)

  return parsed
}

const lightDarkPattern = /light-dark\(\s*([^\s,()]+)\s*,\s*([^\s,()]+)\s*\)/gu

// A customized accent is a light-dark() pair, and the probe has no color scheme
// to pick a side by.
function pickScheme(declaration: string, colorScheme: string) {
  return declaration.replace(
    lightDarkPattern,
    colorScheme === "dark" ? "$2" : "$1"
  )
}

function readColors(canvas: HTMLCanvasElement): number[] | null {
  const style = getComputedStyle(canvas)
  const channels: number[] = []

  for (const [index, token] of colorTokens.entries()) {
    const color = parseColor(
      pickScheme(style.getPropertyValue(token), style.colorScheme)
    )

    if (color) {
      channels.push(...color)
    } else if (index < requiredColors) {
      return null
    } else {
      channels.push(...channels.slice(-3))
    }
  }

  return channels
}

function readSpeed(canvas: HTMLCanvasElement): number {
  const declared = Number.parseFloat(
    getComputedStyle(canvas).getPropertyValue(speedToken)
  )

  if (!Number.isFinite(declared)) {
    return defaultSpeed
  }

  return Math.min(Math.max(declared, slowest), fastest)
}

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)

  if (!shader) {
    return null
  }

  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    return shader
  }

  gl.deleteShader(shader)

  return null
}

function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)

  if (!(vertex && fragment)) {
    return null
  }

  const program = gl.createProgram()

  if (!program) {
    return null
  }

  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)

    return null
  }

  return program
}

function createContext(canvas: HTMLCanvasElement) {
  try {
    return canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    })
  } catch {
    return null
  }
}

function setUp(canvas: HTMLCanvasElement) {
  const gl = createContext(canvas)

  if (!gl) {
    return null
  }

  const program = link(gl)

  if (!program) {
    return null
  }

  const buffer = gl.createBuffer()

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, coverVertices, gl.STATIC_DRAW)
  // biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram is a WebGL call, and the rule matches it by name
  gl.useProgram(program)

  const position = gl.getAttribLocation(program, "p")

  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  return {
    gl,
    uniforms: {
      colors: colorTokens.map((_, index) =>
        gl.getUniformLocation(program, `u_c${index + 1}`)
      ) as FieldUniforms["colors"],
      program: gl.getUniformLocation(program, "u_v"),
      resolution: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_t"),
    },
  }
}

function isPaintable(canvas: HTMLCanvasElement): boolean {
  if (canvas.clientWidth < smallestSide || canvas.clientHeight < smallestSide) {
    return false
  }

  const rect = canvas.getBoundingClientRect()

  return (
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  )
}

function draw(field: Field, seconds: number) {
  const { gl, uniforms } = field
  const resolutionScale = resolutionScales[field.program]
  const width = Math.max(
    smallestSide,
    Math.round(field.canvas.clientWidth * resolutionScale)
  )
  const height = Math.max(
    smallestSide,
    Math.round(field.canvas.clientHeight * resolutionScale)
  )

  if (width !== field.width || height !== field.height) {
    field.width = width
    field.height = height
    field.canvas.width = width
    field.canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.uniform2f(uniforms.resolution, width, height)
  }

  for (const [index, location] of uniforms.colors.entries()) {
    const channel = index * 3

    gl.uniform3f(
      location,
      field.colors[channel],
      field.colors[channel + 1],
      field.colors[channel + 2]
    )
  }

  gl.uniform1i(uniforms.program, fieldPrograms[field.program])
  gl.uniform1f(uniforms.time, seconds)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

// True while the field still has a reason to be woken up: it is animating, or it
// is frozen and has not landed its one frame yet.
function paint(field: Field, now: number): boolean {
  if (field.frozen && field.drawn) {
    return false
  }

  if (field.gl.isContextLost()) {
    report(field.canvas, field.program, "unavailable")

    return false
  }

  if (!isPaintable(field.canvas)) {
    return true
  }

  const seconds = field.frozen
    ? frozenSeconds
    : ((now - startedAt) / 1000) * field.speed

  draw(field, seconds)
  field.drawn = true

  return !field.frozen
}

function run(now: number) {
  animationFrame = 0

  let wanted = false

  for (const field of fields) {
    if (paint(field, now)) {
      wanted = true
    }
  }

  if (wanted) {
    animationFrame = requestAnimationFrame(run)
  }
}

function wake() {
  if (animationFrame !== 0 || fields.size === 0) {
    return
  }

  const now = performance.now()

  if (startedAt === 0) {
    startedAt = now
  }

  run(now)
}

// The tokens are read off the element, so anything that restyles the page can
// change them. The color mode toggle is the one that happens mid-presentation.
function watchRoot() {
  if (rootObserver || typeof MutationObserver === "undefined") {
    return
  }

  rootObserver = new MutationObserver(() => {
    for (const field of fields) {
      const colors = readColors(field.canvas)

      if (colors) {
        field.colors = colors
      }

      field.speed = readSpeed(field.canvas)
      field.drawn = false
    }

    wake()
  })

  rootObserver.observe(document.documentElement, {
    attributeFilter: ["class", "style", "data-slide-color-mode"],
    attributes: true,
  })
}

function unwatchRoot() {
  if (fields.size > 0 || !rootObserver) {
    return
  }

  rootObserver.disconnect()
  rootObserver = null
}

// What the canvas says about itself, which is what a theme selects on and what
// the browser tests read.
function report(
  canvas: HTMLCanvasElement,
  field: SlideMotionField,
  state: MotionFieldState
) {
  canvas.setAttribute(motionFieldAttribute, field)
  canvas.setAttribute(motionFieldStateAttribute, state)
}

function release(field: Field) {
  // The context outlives the element otherwise, and a deck navigates through
  // dozens of slides in a sitting.
  field.gl.getExtension("WEBGL_lose_context")?.loseContext()
}

/**
 * Paint a canvas with one of the shader fields, and join it to the page's loop.
 *
 * Returns null when the browser has no WebGL 2 to give, which leaves the canvas
 * transparent over whatever the theme painted underneath it.
 */
export function startMotionField(
  canvas: HTMLCanvasElement,
  options: MotionFieldOptions
): MotionFieldHandle | null {
  const context = setUp(canvas)
  const colors = context && readColors(canvas)

  if (!(context && colors)) {
    report(canvas, options.field, "unavailable")

    return null
  }

  const field: Field = {
    canvas,
    colors,
    drawn: false,
    frozen: options.frozen,
    gl: context.gl,
    height: 0,
    program: options.field,
    speed: readSpeed(canvas),
    uniforms: context.uniforms,
    width: 0,
  }

  fields.add(field)
  watchRoot()
  report(canvas, options.field, options.frozen ? "frozen" : "running")
  wake()

  return {
    refresh: (next: MotionFieldOptions) => {
      field.frozen = next.frozen
      field.program = next.field
      field.drawn = false
      field.colors = readColors(canvas) ?? field.colors
      field.speed = readSpeed(canvas)
      report(canvas, next.field, next.frozen ? "frozen" : "running")
      wake()
    },
    stop: () => {
      fields.delete(field)
      release(field)
      unwatchRoot()

      if (fields.size === 0 && animationFrame !== 0) {
        cancelAnimationFrame(animationFrame)
        animationFrame = 0
        startedAt = 0
      }
    },
  }
}
