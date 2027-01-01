/*
 * Long work in slices, so that the page draws and answers in between. A slice
 * lasts minSliceMs, or longer where the page comes back late, because a slow
 * page would starve the work otherwise.
 */

const minSliceMs = 7
const maxSliceMs = 40

let sliceStart = 0
let sliceMs = minSliceMs
let pausedAt = 0

/* A message comes back sooner than a timer, which browsers hold for a while. */
const { port1, port2 } = new MessageChannel()
const waiting: (() => void)[] = []

port1.onmessage = () => {
  const now = performance.now()

  sliceStart = now
  sliceMs = Math.min(maxSliceMs, Math.max(minSliceMs, (now - pausedAt) / 4))
  waiting.shift()?.()
}

/* Hands over to the page when the slice is used up, and returns null before. */
export function breathe(): Promise<void> | null {
  if (performance.now() - sliceStart < sliceMs) {
    return null
  }

  return new Promise((resume) => {
    pausedAt = performance.now()
    waiting.push(resume)
    port2.postMessage(null)
  })
}

export async function inSlices<T>(
  items: Iterable<T>,
  work: (item: T) => void
): Promise<void> {
  for (const item of items) {
    const pause = breathe()

    if (pause) {
      // biome-ignore lint/performance/noAwaitInLoops: the pause between two items is what this is for
      await pause
    }

    work(item)
  }
}
