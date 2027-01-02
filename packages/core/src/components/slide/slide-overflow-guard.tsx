"use client"

import { useEffect, useRef, useState } from "react"
import type { SlideLayoutFinding } from "../../lib/slide-layout"
import {
  describeSlideLayoutFinding,
  measureSlideLayout,
} from "../../lib/slide-layout"
import { useIsPresenterPreview } from "./slide-context"

// The boxes whose size decides whether a slide fits. measureSlideLayout does the
// measuring here and in deckard check-overflow.
const observed = [
  "[data-slide-frame]",
  "[data-slide-header]",
  "[data-slide-footer]",
]

function key(finding: SlideLayoutFinding) {
  return `${finding.check}:${finding.band ?? ""}:${finding.part}:${finding.x}:${finding.y}`
}

function isSameReport(left: SlideLayoutFinding[], right: SlideLayoutFinding[]) {
  return (
    left.length === right.length &&
    left.every((finding, index) => key(finding) === key(right[index]))
  )
}

function describe(finding: SlideLayoutFinding) {
  const phrase = describeSlideLayoutFinding(finding)

  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}.`
}

// Development-only feedback: the canvas clips silently, so authors get told the moment a slide asks for more room than it has.
export function SlideOverflowGuard() {
  // The slide itself reports the problem. Its previews would each repeat it.
  return useIsPresenterPreview() ? null : <OverflowReport />
}

function OverflowReport() {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [findings, setFindings] = useState<SlideLayoutFinding[]>([])

  useEffect(() => {
    const canvas = anchorRef.current?.parentElement

    if (!canvas) {
      return
    }

    let frameRequest = 0

    const check = () => {
      cancelAnimationFrame(frameRequest)
      frameRequest = requestAnimationFrame(() => {
        const next = measureSlideLayout(canvas).findings

        setFindings((current) => (isSameReport(current, next) ? current : next))
      })
    }

    const resizeObserver = new ResizeObserver(check)
    const mutationObserver = new MutationObserver(check)

    for (const selector of observed) {
      const element = canvas.querySelector<HTMLElement>(selector)

      if (element) {
        resizeObserver.observe(element)
      }
    }

    mutationObserver.observe(canvas, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    })
    // A step is measured where it lands.
    canvas.addEventListener("transitionend", check)
    // Text measured in a fallback font takes another size once the theme's own arrives.
    document.fonts.addEventListener("loadingdone", check)
    check()

    return () => {
      canvas.removeEventListener("transitionend", check)
      document.fonts.removeEventListener("loadingdone", check)
      cancelAnimationFrame(frameRequest)
      resizeObserver.disconnect()
      mutationObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    for (const finding of findings) {
      console.warn(describe(finding))
    }
  }, [findings])

  return (
    <div aria-hidden ref={anchorRef} style={{ display: "contents" }}>
      {findings.length > 0 ? (
        <div data-slide-overflow="">
          <div data-slide-overflow-list="">
            {findings.map((finding) => (
              <p key={key(finding)}>{describe(finding)}</p>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
