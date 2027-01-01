// biome-ignore-all lint/suspicious/noBitwiseOperators: the generator mixes the bits of a 32-bit integer

export type Random = () => number

/* Numbers from 0 to 1, always the same ones for a seed. */
export function createRandom(seed: number): Random {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d_2b_79_f5) | 0

    let bits = Math.imul(state ^ (state >>> 15), 1 | state)

    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)

    return ((bits ^ (bits >>> 14)) >>> 0) / 4_294_967_296
  }
}

interface Dice {
  /* Runs build with numbers from its own seed, so that editing it leaves
   * everything drawn after it where it is. */
  apart: (seed: number, build: () => void) => void
  pick: <T>(list: readonly T[]) => T
  range: (from: number, to: number) => number
  roll: Random
  skip: (count: number) => void
}

export function createDice(seed: number): Dice {
  let random = createRandom(seed)
  const roll = () => random()

  return {
    apart(otherSeed, build) {
      const before = random

      random = createRandom(otherSeed)
      build()
      random = before
    },
    pick: (list) => list[Math.floor(roll() * list.length)],
    range: (from, to) => from + roll() * (to - from),
    roll,
    skip(count) {
      for (let drawn = 0; drawn < count; drawn += 1) {
        roll()
      }
    },
  }
}
