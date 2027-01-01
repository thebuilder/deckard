export type Triple = [number, number, number]

export function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value))
}

export function mix(from: number, to: number, share: number) {
  return from + (to - from) * share
}

/* Rises from 0 to 1 between the two edges. They may stand in either order. */
export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)

  return t * t * (3 - 2 * t)
}

export function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0)
}

export function range(count: number) {
  return Array.from({ length: count }, (_, index) => index)
}
