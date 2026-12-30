import type { SlideFooterMode, SlideFooterModeInput } from "../types/slides"
import type { ResolvedSlide, SlideDefaults, SlideDefinition } from "./types"

const slugPattern = /^[a-z0-9-]+$/u
// It ends up in a CSS class name, so it has to be a name CSS can select.
const transitionPattern = /^[a-z][a-z0-9-]*$/u
const numericPattern = /^\d+$/u

const fallbackDefaults: SlideDefaults = {
  background: "default",
  footer: "visible",
  header: "auto",
  layout: "default",
  motion: "auto",
  transition: "none",
}

// Decks written against the old three-mode footer keep working: the counter is
// what a visible footer shows now that the navigation buttons live in the corner.
export function normalizeFooterMode(
  mode: SlideFooterModeInput
): SlideFooterMode {
  return mode === "counter" ? "visible" : mode
}

function assertValidSlug(slug: string, number: number) {
  if (slug.trim().length === 0) {
    throw new Error(
      `Slide ${number} has an empty slug. Give it a value or drop the slug so the slide is served at /slides/${number}.`
    )
  }

  if (!slugPattern.test(slug)) {
    throw new Error(
      `Slide ${number} has the slug "${slug}", which is not safe in a URL path. Use lowercase letters, digits, and hyphens.`
    )
  }

  if (numericPattern.test(slug)) {
    throw new Error(
      `Slide ${number} has the numeric slug "${slug}". A numeric slug adds nothing over /slides/${number} and breaks when slides move, so use letters or drop the slug.`
    )
  }
}

function assertValidTransition(transition: string, number: number) {
  if (!transitionPattern.test(transition)) {
    throw new Error(
      `Slide ${number} has the transition "${transition}", which cannot be part of a CSS class name. Start it with a lowercase letter and use lowercase letters, digits, and hyphens.`
    )
  }
}

function claimSlug(slug: string, number: number, claimed: Map<string, number>) {
  const owner = claimed.get(slug)

  if (owner !== undefined) {
    throw new Error(
      `Slides ${owner} and ${number} both use the slug "${slug}". Slide ids must be unique.`
    )
  }

  claimed.set(slug, number)
}

export function resolveSlides(
  slides: SlideDefinition[],
  defaults: Partial<SlideDefaults> = {},
  slidesPath = "/slides"
): ResolvedSlide[] {
  const resolvedDefaults = { ...fallbackDefaults, ...defaults }
  const claimedSlugs = new Map<string, number>()
  const countedTotal = slides.filter((slide) => slide.counted !== false).length
  let countedNumber = 0

  return slides.map((slide, index) => {
    const number = index + 1
    const counted = slide.counted !== false

    if (counted) {
      countedNumber += 1
    }

    if (slide.slug !== undefined) {
      assertValidSlug(slide.slug, number)
      claimSlug(slide.slug, number, claimedSlugs)
    }

    const transition = slide.transition ?? resolvedDefaults.transition
    assertValidTransition(transition, number)

    const id = slide.slug ?? String(number)

    return {
      authoredTitle: slide.title,
      background: slide.background ?? resolvedDefaults.background,
      body: slide.body,
      counted,
      countedNumber,
      countedTotal,
      footer: normalizeFooterMode(slide.footer ?? resolvedDefaults.footer),
      header: slide.header ?? resolvedDefaults.header,
      href: `${slidesPath}/${id}`,
      id,
      index,
      layout: slide.layout ?? resolvedDefaults.layout,
      motion: slide.motion ?? resolvedDefaults.motion,
      notes: slide.notes,
      number,
      slug: slide.slug,
      sourcePath: slide.sourcePath,
      stepCount: slide.stepCount ?? 0,
      title: slide.title ?? `Slide ${number}`,
      transition,
    }
  })
}

export function getSlideById(slides: ResolvedSlide[], id: string) {
  return slides.find((slide) => slide.id === id)
}
