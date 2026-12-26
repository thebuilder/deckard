"use client"

import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { useEffect, useRef } from "react"
import { useIsPresenterPreview } from "./slide-context"

interface StaticMediaBoundaryProps {
  activePath?: string
  children: ReactNode
  className?: string
  enabled?: boolean
}

function findMedia(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLMediaElement>("video, audio")]
}

function freezeMedia(root: HTMLElement) {
  for (const media of findMedia(root)) {
    media.muted = true
    media.autoplay = false
    media.pause()

    if (media instanceof HTMLVideoElement) {
      media.playsInline = true
    }
  }
}

export function StaticMediaBoundary({
  children,
  enabled = false,
  className,
  activePath,
}: StaticMediaBoundaryProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const pathname = usePathname()
  // A presenter preview is a still of the deck, and it only knows it is one after hydration.
  const isPresenterPreview = useIsPresenterPreview()
  const isFrozen = enabled || isPresenterPreview

  useEffect(() => {
    const root = rootRef.current

    if (!root) {
      return
    }

    if (activePath && pathname !== activePath) {
      freezeMedia(root)
      return
    }

    if (!isFrozen) {
      return
    }

    freezeMedia(root)

    const observer = new MutationObserver(() => {
      freezeMedia(root)
    })

    observer.observe(root, {
      childList: true,
      subtree: true,
    })

    return () => observer.disconnect()
  }, [activePath, isFrozen, pathname])

  useEffect(() => {
    let interrupted: HTMLMediaElement[] = []

    function handleVisibilityChange() {
      const root = rootRef.current

      if (!root) {
        return
      }

      if (document.hidden) {
        interrupted = findMedia(root).filter((media) => !media.paused)

        for (const media of interrupted) {
          media.pause()
        }

        return
      }

      for (const media of interrupted) {
        // The browser can refuse to play. The media stays paused then.
        media.play().catch(() => undefined)
      }

      interrupted = []
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [])

  return (
    <div className={className} ref={rootRef}>
      {children}
    </div>
  )
}
