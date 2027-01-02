"use client"

import { useCallback, useState } from "react"

export function Counter() {
  const [count, setCount] = useState(0)
  const increment = useCallback(() => {
    setCount((current) => current + 1)
  }, [])

  return (
    <button onClick={increment} type="button">
      Clicked {count} times
    </button>
  )
}
