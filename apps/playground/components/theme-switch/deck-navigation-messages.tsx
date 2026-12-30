"use client"

import type { SlideSummary } from "@thebuilder/deckard-core"
import { useSlideStepper } from "@thebuilder/deckard-core/components"
import { useEffect } from "react"

/*
 * A page that frames the deck can move it: `{ type: "deckard:view", slide }`,
 * where `slide` is a slide id. The deck answers every slide it lands on with
 * `{ type: "deckard:slide", slide }`, so controls outside the frame follow a
 * reader who presses a key inside it.
 */
export function DeckNavigationMessages({
  slide,
  slides,
}: {
  slide: SlideSummary
  slides: SlideSummary[]
}) {
  const goTo = useSlideStepper()?.goTo

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage({ slide: slide.id, type: "deckard:slide" }, "*")
    }
  }, [slide.id])

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const data: unknown = event.data

      if (
        typeof data !== "object" ||
        data === null ||
        !("type" in data && "slide" in data) ||
        data.type !== "deckard:view"
      ) {
        return
      }

      const target = slides.find(({ id }) => id === data.slide)

      if (target && target.id !== slide.id) {
        goTo?.(target.href)
      }
    }

    window.addEventListener("message", handleMessage)

    return () => window.removeEventListener("message", handleMessage)
  }, [goTo, slide.id, slides])

  return null
}
