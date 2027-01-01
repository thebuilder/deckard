import { PerspectiveCamera, Vector3 } from "three"
import type { Blocker } from "./builder.ts"
import type {
  Framing,
  HeroLayout,
  HeroSize,
  UprightFraming,
  WideFraming,
} from "./framing.ts"
import { drift, eyeHeight, frameHero, heroEdges, roofTan } from "./framing.ts"
import { heroBoard } from "./hero-board.ts"
import { distanceTo } from "./light.ts"
import type { Look } from "./look.ts"
import { clamp, mix, smoothstep } from "./math.ts"
import { nearBlock } from "./near-block.ts"
import { createSpring } from "./spring.ts"
import type { Uniforms } from "./uniforms.ts"

/* The pointer over the hero. x and y run from -1 to 1, with y up. */
export interface CityPointer {
  down: boolean
  /* How far a finger has pulled the picture sideways, in widths of the hero. */
  drag: number
  /* The page is paused, or the reader is at the copy. */
  hold: boolean
  /* Seconds since the last move. */
  idle: number
  inside: boolean
  /* The last input came from a finger. */
  touch: boolean
  x: number
  y: number
}

interface ViewerOptions {
  blockers: readonly Blocker[]
  isTouchScreen: boolean
  look: Look
  reducedMotion: boolean
  uniforms: Uniforms
}

/* Seconds without a move after which the pointer no longer leads. */
const mouseLeads = 6
const touchLeads = 1.6

/* How far the lamp reaches where it meets nothing. */
const lampReach = 620

/* Seconds in which the picture eases from the still into its own framing. */
const openingSeconds = 2.4

/* Where the camera stands, how it is turned, and its lens. */
interface Pose {
  lensX: number
  lensY: number
  roll: number
  /* Tangent of half the view height. */
  tan: number
  tilt: number
  turn: number
  x: number
  y: number
  z: number
}

interface Shot {
  aspect: number
  framing: Framing
}

function takeShot(layout: HeroLayout): Shot {
  return { aspect: layout.width / layout.height, framing: frameHero(layout) }
}

/* The pose for a picture that is cropped to another shape, with its middle in
 * the middle, as object-fit: cover does. */
function crop(pose: Pose, from: number, to: number): Pose {
  const wider = Math.max(1, to / from)
  const higher = Math.max(1, from / to)

  return {
    ...pose,
    lensX: pose.lensX * higher,
    lensY: pose.lensY * wider,
    tan: pose.tan / wider,
  }
}

function blend(from: Pose, to: Pose, share: number): Pose {
  return {
    lensX: mix(from.lensX, to.lensX, share),
    lensY: mix(from.lensY, to.lensY, share),
    roll: mix(from.roll, to.roll, share),
    tan: mix(from.tan, to.tan, share),
    tilt: mix(from.tilt, to.tilt, share),
    turn: mix(from.turn, to.turn, share),
    x: mix(from.x, to.x, share),
    y: mix(from.y, to.y, share),
    z: mix(from.z, to.z, share),
  }
}

function yawOf({ x, z }: Vector3) {
  return Math.atan2(x, -z)
}

function pitchOf({ x, y, z }: Vector3) {
  return Math.atan2(y, Math.hypot(x, z))
}

/* The camera and the lamp that hangs below it. */
export function createViewer({
  blockers,
  isTouchScreen,
  look,
  reducedMotion,
  uniforms,
}: ViewerOptions) {
  const camera = new PerspectiveCamera(50, 1, 1, 4200)
  const eye = uniforms.uEye.value
  const lamp = uniforms.uLampPos.value
  /* Turn, rise, and roll that the pointer asks for. */
  const lean = createSpring([0, 0, 0], 7, 4.3)
  const aim = createSpring([0, 0], 46, 10.5)
  const ray = new Vector3()
  const corner = new Vector3()
  /* Where the lamp shines on upright screens while nobody leads it. */
  const spot = new Vector3(45, 6, -160)
  const lens = { tan: 1, x: 0, y: 0 }
  let own: Shot | null = null
  let opening: Shot | null = null
  let size = { height: 1, width: 1 }
  let lampPower = 0.3
  /* From 0 to 1: the viewer wanders while the pointer rests. */
  let roam = 0

  /* The direction in which the pointer lies. */
  const towards = ({ x, y }: CityPointer, out: Vector3) =>
    out
      .set((x - lens.x) * lens.tan * camera.aspect, (y - lens.y) * lens.tan, -1)
      .applyQuaternion(camera.quaternion)
      .normalize()

  /*
   * Upright screens: the viewer glides along the street while the lens keeps
   * the hero screen in its place below the copy. The near wall, the screen and
   * the far towers move against each other, and the slide stays readable.
   */
  const glide = (
    { driftMiddle, screenCentre, screenTop, screenWidth }: UprightFraming,
    aspect: number,
    time: number,
    scrolled: number
  ): Pose => {
    const { left, right } = heroEdges
    const offset = drift(time, driftMiddle)
    const [turn, , roll] = lean.at

    const x = offset.x + turn * 10
    const y = eyeHeight + offset.y - scrolled * 8
    const distance = offset.z - right.z
    const leftTan = (left.x - x) / (offset.z - left.z)
    const rightTan = (right.x - x) / distance
    const across = (rightTan - leftTan) / (2 * screenWidth)
    const frameTop = heroBoard.y + heroBoard.height / 2 + 3.6

    const tan = across / aspect

    return {
      lensX:
        screenCentre -
        (leftTan + rightTan) / 2 / across +
        0.02 * Math.sin(time * 0.41) -
        turn * 0.34,
      lensY:
        screenTop -
        (frameTop - y) / distance / tan -
        0.012 * (1 - Math.cos(time * 0.33)),
      roll: -roll * 0.006 - Math.sin(time * 0.27) * 0.0022,
      tan,
      tilt: 0,
      turn: 0,
      x,
      y,
      z: offset.z,
    }
  }

  /* Wide screens: the viewer hovers beside the near block. */
  const hover = (
    { lensX, lensY, roofLimit, tan, viewerX, viewerY }: WideFraming,
    time: number,
    scrolled: number
  ): Pose => {
    const [turn, rise, roll] = lean.at
    const swayX = Math.sin(time * 0.19) * 0.7 + Math.sin(time * 0.47) * 0.22
    const swayY =
      Math.sin(time * 0.31 + 1) * 0.55 + Math.sin(time * 0.83) * 0.12
    /* On narrow pages the copy ends close to the edge of the wall, which then
     * may move only a little. */
    const wander = viewerX < 0 ? 0.5 : 1.7
    const x =
      viewerX +
      turn * (turn > 0 ? 1.7 : 3.6) +
      swayX * 0.8 +
      roam * (Math.sin(time * 0.21) * wander - 0.5)
    let y = rise * 2.6 + swayY
    let tilt = rise * 0.012 - y * 0.0012

    /* Rising and looking up both push the roof line down towards the headline,
     * so that motion eases into a limit. */
    const drop = y / -nearBlock.z + tilt

    if (drop > 0) {
      const room = Math.max(0.002, (lensY - roofLimit) * tan + roofTan(viewerY))
      const eased = (room * (1 - Math.exp(-drop / room))) / drop

      y *= eased
      tilt *= eased
    }

    return {
      lensX,
      lensY,
      roll: -roll * 0.011 - Math.sin(time * 0.27) * 0.0022,
      tan,
      tilt,
      turn: -turn * 0.012 + (x - viewerX) * 0.0016,
      x,
      y: viewerY + y - scrolled * 6,
      z: rise * 1.2 - roam * 1.6 * (1 - Math.cos(time * 0.15)),
    }
  }

  const poseOf = ({ aspect, framing }: Shot, time: number, scrolled: number) =>
    framing.isUpright
      ? glide(framing, aspect, time, scrolled)
      : hover(framing, time, scrolled)

  const findPose = (shot: Shot, time: number): Pose => {
    const scrolled = isTouchScreen ? clamp(scrollY / size.height, 0, 1) : 0
    const pose = poseOf(shot, time, scrolled)

    /* Nothing moves with reduced motion, so the page fades between the two. */
    if (!opening || reducedMotion || time >= openingSeconds) {
      return pose
    }

    return blend(
      crop(poseOf(opening, time, 0), opening.aspect, shot.aspect),
      pose,
      smoothstep(0, openingSeconds, time)
    )
  }

  const stepLean = (
    step: number,
    { drag, touch, x, y }: CityPointer,
    isLeading: boolean
  ) => {
    if (!touch) {
      const turn = isLeading ? x : 0

      lean.step([turn, isLeading ? y : 0, turn], step)
    } else if (drag) {
      const turn = clamp(-drag * 1.7, -1, 1)

      lean.step([turn, 0, turn], step, 60, 13)
    } else {
      lean.step([0, 0, 0], step, 9, 3.4)
    }
  }

  const stepCamera = (time: number) => {
    if (!own) {
      return
    }

    const pose = findPose(own, time)

    eye.set(pose.x, pose.y, pose.z)
    lens.tan = pose.tan
    lens.x = pose.lensX
    lens.y = pose.lensY
    camera.aspect = own.aspect
    camera.position.copy(eye)
    camera.rotation.set(pose.tilt, pose.turn, pose.roll, "YXZ")
    camera.fov = (Math.atan(lens.tan) * 360) / Math.PI
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = -lens.x
    camera.projectionMatrix.elements[9] = -lens.y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    uniforms.uInverse.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse
    )
  }

  /* Points the ray from the lamp at what the pointer covers. */
  const followPointer = (pointer: CityPointer) => {
    towards(pointer, ray)

    const origin = eye.toArray()
    const direction = ray.toArray()
    const toGround = ray.y < 0 ? -eye.y / ray.y : lampReach
    const distance = Math.min(
      lampReach,
      toGround,
      ...blockers.map((blocker) => distanceTo(blocker, origin, direction))
    )

    ray.multiplyScalar(distance).add(eye)
    spot.copy(ray)
    ray.sub(lamp)
  }

  /* Turns the lamp at once. */
  const aimLamp = () => {
    aim.at[0] = yawOf(ray)
    aim.at[1] = pitchOf(ray)
  }

  const stepLamp = (
    time: number,
    step: number,
    pointer: CityPointer,
    isLeading: boolean
  ) => {
    const isUpright = own?.framing.isUpright === true
    const beside = isUpright ? 0.6 : 1

    lamp.set(eye.x + 8 * beside, eye.y - 7, eye.z + 2)

    if (isLeading) {
      followPointer(pointer)
      lampPower = Math.min(1, lampPower + step * 4)
    } else if (isUpright) {
      /* The towers are out of the picture, so the lamp wanders over the
       * street. */
      const follow = 1 - Math.exp(-step * 0.9)

      corner.set(
        22 + 20 * Math.sin(time * 0.31),
        2,
        -172 + 16 * Math.sin(time * 0.31 + 0.6)
      )
      spot.lerp(corner, follow)
      lampPower += (0.32 - lampPower) * follow
      ray.copy(spot).sub(lamp)
    } else {
      lampPower = Math.max(0.3, lampPower - step)
      ray
        .set(
          -34 + 46 * Math.sin(time * 0.23 + 0.2),
          92 + 30 * Math.sin(time * 0.17 + 0.6),
          -300
        )
        .sub(lamp)
    }

    uniforms.uLamp.value =
      look.lampPower * (reducedMotion && isLeading ? 1 : lampPower)

    if (reducedMotion) {
      aimLamp()
    } else {
      aim.step([yawOf(ray), pitchOf(ray)], step)
    }

    const [yaw, pitch] = aim.at
    const flat = Math.cos(pitch)

    uniforms.uLampDir.value.set(
      Math.sin(yaw) * flat,
      Math.sin(pitch),
      -Math.cos(yaw) * flat
    )
  }

  return {
    aimLamp,
    camera,
    /* True while a finger turns the view, or the view swings back. */
    isTurning: (pointer: CityPointer) =>
      pointer.drag !== 0 || Math.abs(lean.speed[0]) > 0.05,
    lens,
    resize(next: HeroSize): Framing {
      size = next
      own = takeShot(next)
      opening = next.opening ? takeShot(next.opening) : null

      return own.framing
    },
    step(time: number, step: number, pointer: CityPointer) {
      const leads = pointer.touch ? touchLeads : mouseLeads
      const isLeading = pointer.inside && pointer.idle < leads
      const wants = isTouchScreen || pointer.idle > 8 ? 1 : 0

      stepLean(step, pointer, isLeading)
      roam += (wants - roam) * (1 - Math.exp(-step * 0.3))
      stepCamera(time)
      stepLamp(time, step, pointer, isLeading)
    },
    towards,
  }
}

export type Viewer = ReturnType<typeof createViewer>
