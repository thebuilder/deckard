import type { Triple } from "./math.ts"

/* Everything that differs between night and day. */

export interface Look {
  /* How bright the light cones of cars and craft are. */
  beams: number
  /* Constants of the shaders, as GLSL. */
  defines: Record<string, string>
  hasRain: boolean
  lampPower: number
  /* The color of the page below the hero, as sRGB. */
  page: Triple
  screenGain: number
  /* How far a deep slide may be lifted. */
  slideLift: number
  /* Where the sun stands, seen from the city. Night has none. */
  sun: Triple | null
}

const night: Look = {
  beams: 0.5,
  defines: {
    ASPHALT: ".050",
    BEZEL: "vec3(.012, .015, .017)",
    BLOOM: ".10",
    BOARD_GAIN: ".72",
    CAR_LIGHT: "1.",
    CONCRETE: "vec3(.335, .35, .355)",
    DAMP: ".24",
    DRY: "-.085",
    EXPOSURE: "1.1",
    FOG_BASE: ".00095",
    FOG_H: "80.",
    FOG_LOW: ".0013",
    FOG_START: "0.",
    GRAIN: ".016",
    HAZE_GAIN: ".27",
    LAMP_GAIN: "2.4",
    LAMP_HAZE: "9.",
    MIRROR: "1.7",
    PAINTED: ".34",
    PAUSE: ".74",
    PUDDLE: ".66",
    SCREEN_FOG: ".20",
    SCREEN_GAIN: "7.5",
    SCREEN_VEIL: ".08",
    SETTLE: ".15",
    SLAB: ".095",
    SPEC_GAIN: "3.",
    STAIN: "vec3(1.06, 1., .91)",
    VIGNETTE: ".55",
    WET: "1.",
    WINDOW_GAIN: "4.5",
  },
  hasRain: true,
  lampPower: 1.7,
  page: [8 / 255, 13 / 255, 16 / 255],
  screenGain: 1.7,
  slideLift: 3,
  sun: null,
}

const day: Look = {
  beams: 0,
  defines: {
    ASPHALT: ".125",
    BEZEL: "vec3(.035, .042, .048)",
    BLOOM: ".04",
    BOARD_GAIN: "1.",
    CAR_LIGHT: ".22",
    CONCRETE: "vec3(.43, .46, .48)",
    DAMP: ".26",
    DAY: "",
    DRY: "-.10",
    EXPOSURE: "1.0",
    FOG_BASE: ".00055",
    FOG_H: "20.",
    FOG_LOW: ".0012",
    FOG_START: "120.",
    GRAIN: ".012",
    HAZE_GAIN: ".05",
    LAMP_GAIN: ".6",
    LAMP_HAZE: "0.",
    MIRROR: "1.",
    PAINTED: ".55",
    PAUSE: ".4",
    PUDDLE: ".70",
    SCREEN_FOG: ".06",
    SCREEN_GAIN: "1.6",
    SCREEN_VEIL: ".0",
    SETTLE: ".16",
    SLAB: ".20",
    SPEC_GAIN: "1.",
    STAIN: "vec3(1.02, 1., .965)",
    VIGNETTE: ".10",
    WET: ".30",
    WINDOW_GAIN: ".25",
  },
  hasRain: false,
  lampPower: 3,
  page: [1, 1, 1],
  screenGain: 1.14,
  slideLift: 1.9,
  sun: [0.36, 0.6, 0.72],
}

export const looks: Record<"dark" | "light", Look> = { dark: night, light: day }
