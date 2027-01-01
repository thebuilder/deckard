interface Spring {
  /* Where the channels are now. */
  at: number[]
  speed: number[]
  step: (
    target: readonly number[],
    seconds: number,
    stiffness?: number,
    damping?: number
  ) => void
}

const stepsPerSecond = 120

/* A damped spring on any number of channels. */
export function createSpring(
  start: readonly number[],
  restStiffness: number,
  restDamping: number
): Spring {
  const at = [...start]
  const speed = start.map(() => 0)

  return {
    at,
    speed,
    step(target, seconds, stiffness = restStiffness, damping = restDamping) {
      const steps = Math.max(1, Math.ceil(seconds * stepsPerSecond))
      const step = seconds / steps

      for (let done = 0; done < steps; done += 1) {
        for (const [channel, goal] of target.entries()) {
          const pull = (goal - at[channel]) * stiffness

          speed[channel] += (pull - speed[channel] * damping) * step
          at[channel] += speed[channel] * step
        }
      }
    },
  }
}
