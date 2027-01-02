"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import type { SlideSummary } from "../../deck/types"

// Nothing on a slide links to its neighbors, so Next does not prefetch them.
export function SlidePrefetch({ slides = [] }: { slides?: SlideSummary[] }) {
  const router = useRouter()

  useEffect(() => {
    for (const href of new Set(slides.map((slide) => slide.href))) {
      router.prefetch(href)
    }
  }, [router, slides])

  return null
}
