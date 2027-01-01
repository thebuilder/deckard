import { sum } from "./math.ts"

/*
 * Keeps the pace by giving up quality. Level 0 draws everything, 1 draws
 * cheaper air and reflections, 2 plainer edges, and every level above that a
 * little less resolution.
 */

const lastLevel = 10

/* Pictures in a sample, and how many of the quickest of them count. */
const sampleSize = 45
const sampleKept = 40

const tooSlow = 1.28
const fastEnough = 1.12

/* Three steps that win less than this mean that the page itself runs slower,
 * for instance to save a battery. */
const worthwhile = 0.94
const maxPatience = 64

interface Pacer {
  restart: () => void
  /* Takes the seconds between two drawn pictures and the seconds wanted. */
  step: (seconds: number, target: number) => void
}

export function createPacer(setLevel: (level: number) => void): Pacer {
  let level = 0
  /* Seconds that do not count: the first pictures after a change are slow. */
  let skip = 1.5
  let times: number[] = []
  let goal = 0
  let firstMean = 0
  let stepsDown = 0
  let goodSamples = 0
  /* Good samples before a level comes back. It grows when a climb fails. */
  let patience = 4
  let hasClimbed = false

  const go = (to: number) => {
    level = to
    skip = 0.4
    setLevel(to)
  }

  const slowDown = (mean: number) => {
    goodSamples = 0

    if (hasClimbed) {
      hasClimbed = false
      patience = Math.min(maxPatience, patience * 3)
    }

    if (stepsDown === 0) {
      firstMean = mean
    }

    if (stepsDown === 3 && mean > firstMean * worthwhile) {
      goal = mean
      stepsDown = 0
      go(0)
    } else if (level < lastLevel) {
      stepsDown += 1
      go(level + 1)
    }
  }

  const recover = (isFast: boolean) => {
    stepsDown = 0

    if (isFast && level > 0) {
      goodSamples += 1

      if (goodSamples >= patience) {
        goodSamples = 0
        hasClimbed = true
        go(level - 1)

        return
      }
    }

    if (hasClimbed && goodSamples > 1) {
      hasClimbed = false
    }
  }

  return {
    restart() {
      skip = Math.max(skip, 1.5)
      times = []
    },
    step(seconds, target) {
      if (skip > 0) {
        skip -= seconds

        return
      }

      times.push(seconds)

      if (times.length < sampleSize) {
        return
      }

      const kept = times.sort((a, b) => a - b).slice(0, sampleKept)
      const mean = sum(kept) / sampleKept
      const wanted = Math.max(goal, target)

      times = []

      if (mean > wanted * tooSlow) {
        slowDown(mean)
      } else {
        recover(mean < wanted * fastEnough)
      }
    },
  }
}
