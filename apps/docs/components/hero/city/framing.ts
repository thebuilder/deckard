import { heroBoard } from "./hero-board.ts"
import { clamp } from "./math.ts"
import { nearBlock } from "./near-block.ts"

/* The page's text over the canvas, in CSS pixels from its top left corner. */
interface CopyBox {
  bottom: number
  right: number
  top: number
}

/* A hero as it is laid out, in CSS pixels. */
export interface HeroLayout {
  copy: CopyBox
  height: number
  width: number
}

export interface HeroSize extends HeroLayout {
  /* The layout that the still on the page was drawn for. The scene starts as a
   * copy of that still, cropped as the page crops it, and eases into its own
   * framing. */
  opening?: HeroLayout
  /* Device pixels for a CSS pixel. */
  ratio: number
}

/* Positions in the picture run from -1 to 1, with y up. Verticals stay upright
 * because the lens shifts where a camera would tilt. */

/* The copy lies over the sky, and the hero screen hangs below it. */
export interface UprightFraming {
  /* The middle of the viewer's path, in metres to the right of where it
   * starts. */
  driftMiddle: number
  isUpright: true
  /* Where the hero screen is, from side to side. */
  screenCentre: number
  screenTop: number
  /* The share of the picture that the hero screen is wide. */
  screenWidth: number
}

/* The copy stands on the near block at the lower left. */
export interface WideFraming {
  isUpright: false
  /* Lens shift. */
  lensX: number
  lensY: number
  /* The roof line of the near block stays above this. */
  roofLimit: number
  /* Tangent of half the view height. */
  tan: number
  /* Where the viewer hovers, in metres. */
  viewerX: number
  viewerY: number
}

export type Framing = UprightFraming | WideFraming

/* The viewer's height at rest. */
export const eyeHeight = 42

/* The lower edge of the parapet, which is the roof line of the near block. */
const roofHeight = nearBlock.height - 0.2

/* Tangent from the eye to the roof line. */
export function roofTan(eyeY: number) {
  return (roofHeight - eyeY) / -nearBlock.z
}

/* Air around the copy in pixels, which the swaying of the camera uses up. */
const airAbove = 24
const airBelow = 24
const airBeside = 30

/* The street below the hero screen gets at least this many pixels. */
const streetRoom = 100

/* Seen from the side, the hero screen and the foot of its tower are this much
 * lower than they are wide. */
const towerShape = 0.87

/* The share of the picture the hero screen may take. Wider than this, it hides
 * the street beside it on a tablet. */
const screenShare = { max: 0.72, min: 0.5 }

function frameUpright({ copy, height, width }: HeroLayout): UprightFraming {
  const top = copy.bottom + airBelow
  const room = height - top - streetRoom
  const screenWidth = clamp(
    room / (towerShape * width),
    screenShare.min,
    screenShare.max
  )

  return {
    /* A small hero screen leaves room beside it. The near block would fill that
     * if the viewer went as far to the left as elsewhere. */
    driftMiddle: clamp(2 - (screenWidth - screenShare.min) * 29, -3.2, 2),
    isUpright: true,
    screenCentre: Math.max(0.014, 0.885 - screenWidth),
    screenTop: 1 - (2 * top) / height,
    screenWidth,
  }
}

function frameWide({ copy, height, width }: HeroLayout): WideFraming {
  const aspect = width / height
  const tan = Math.max(0.42, 0.745 / aspect)
  const lensX = 0.1

  /* The near block has to reach past the copy, so on narrower screens the
   * viewer hovers further left. */
  const copyRight = ((copy.right + airBeside) / width) * 2 - 1
  const copyEdge = (copyRight - lensX) * -nearBlock.z * tan * aspect
  const viewerX = clamp(nearBlock.x - copyEdge, -14, 0)
  const widerTan = tan * (1 - viewerX * 0.014)

  /* On low screens the lens shifts up, until the roof line is above the copy.
   * Where that would cut off the hero screen, the viewer sinks as well: the roof
   * line is near, so it rises much faster than the hero screen. */
  const roofLimit = 1 - (2 * (copy.top - airAbove)) / height
  const roof = roofLimit + 0.03
  const lensY = clamp(roof - roofTan(eyeHeight) / widerTan, 0.12, 0.32)
  const roofBelow = Math.max(0, (roof - lensY) * widerTan - roofTan(eyeHeight))

  return {
    isUpright: false,
    lensX,
    lensY,
    roofLimit,
    tan: widerTan,
    viewerX,
    viewerY: eyeHeight + roofBelow * nearBlock.z,
  }
}

/* styles/hero.css puts the copy at the top of a hero that is higher than wide,
 * and at the bottom of the others. */
export function frameHero(size: HeroLayout): Framing {
  return size.width > size.height ? frameWide(size) : frameUpright(size)
}

/* The path of the viewer on upright screens, one loop in this many seconds. */
const driftPeriod = 34
const driftReach = 14

/* Sideways from in front of the near block to the middle of the street, forward
 * and back, up and down. It starts at the resting point, already moving. */
export function drift(time: number, middle: number) {
  const angle = (time * 2 * Math.PI) / driftPeriod
  const turned = 1 - Math.cos(angle)
  const phase = Math.asin(-middle / driftReach)

  return {
    x: middle + driftReach * Math.sin(angle + phase),
    y: 1.5 * turned,
    z: -7.5 * turned,
  }
}

/* Edges of the hero screen on the ground. */
const halfX = (Math.cos(heroBoard.yaw) * heroBoard.width) / 2
const halfZ = (-Math.sin(heroBoard.yaw) * heroBoard.width) / 2

export const heroEdges = {
  left: { x: heroBoard.x - halfX, z: heroBoard.z - halfZ },
  right: { x: heroBoard.x + halfX, z: heroBoard.z + halfZ },
}
