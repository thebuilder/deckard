import { useCallback, useEffect, useState } from "react"

// Null until the deck first connects, which starts it. After that only the
// presenter starts, pauses, or zeroes it.
interface TimerState {
  accumulatedMs: number
  runningSince: number | null
}

function timerElapsed(timer: TimerState, now: number) {
  return timer.runningSince === null
    ? timer.accumulatedMs
    : timer.accumulatedMs + now - timer.runningSince
}

const timerStorageKey = "deckard-presenter-timer"

// The timer outlives a reload of this window. Storage can be blocked, and the
// timer then lasts as long as the page does.
function readStoredTimer(): TimerState | null {
  try {
    const stored: unknown = JSON.parse(
      window.sessionStorage.getItem(timerStorageKey) ?? "null"
    )

    return stored as TimerState | null
  } catch {
    return null
  }
}

function storeTimer(timer: TimerState) {
  try {
    window.sessionStorage.setItem(timerStorageKey, JSON.stringify(timer))
  } catch {
    // Storage is blocked.
  }
}

/** The time of day, and how long the talk has run. */
export function usePresenterTimer() {
  // Unset until the page is live, because it is prerendered at build time.
  const [clock, setClock] = useState<Date | null>(null)
  const [timer, setTimer] = useState<TimerState | null>(null)

  useEffect(() => {
    setClock(new Date())
    setTimer(readStoredTimer())

    const interval = window.setInterval(() => {
      setClock(new Date())
    }, 1000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (timer) {
      storeTimer(timer)
    }
  }, [timer])

  const start = useCallback(() => {
    setTimer((value) => value ?? { accumulatedMs: 0, runningSince: Date.now() })
  }, [])

  const toggle = useCallback(() => {
    const now = Date.now()
    setClock(new Date(now))
    setTimer((value) =>
      value?.runningSince
        ? { accumulatedMs: timerElapsed(value, now), runningSince: null }
        : { accumulatedMs: value?.accumulatedMs ?? 0, runningSince: now }
    )
  }, [])

  const reset = useCallback(() => {
    const now = Date.now()
    setClock(new Date(now))
    setTimer(
      (value) =>
        value && {
          accumulatedMs: 0,
          runningSince: value.runningSince === null ? null : now,
        }
    )
  }, [])

  return {
    clock,
    elapsedMs: timer && clock ? timerElapsed(timer, clock.getTime()) : 0,
    isRunning: Boolean(timer?.runningSince),
    reset,
    /** Starts a timer that has never run, and leaves any other as it is. */
    start,
    toggle,
  }
}
