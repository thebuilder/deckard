export const overviewSlideParam = "slide"
export const overviewStepParam = "step"

/** The overview, opened from a slide. Closing it goes back to that slide and step. */
export function overviewUrl(href: string, slideId: string, step = 0): string {
  const params = new URLSearchParams({ [overviewSlideParam]: slideId })

  if (step > 0) {
    params.set(overviewStepParam, String(step))
  }

  return `${href}?${params}`
}

/** A slide's address on one of its steps. */
export function slideStepUrl(href: string, step: number): string {
  return step > 0 ? `${href}?step=${step}` : href
}
