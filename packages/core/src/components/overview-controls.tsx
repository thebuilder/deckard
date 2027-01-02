"use client"

import { LayoutGrid } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect } from "react"
import { isKeyOwner, isTypingTarget } from "../lib/event-target"
import { overviewUrl } from "../lib/overview-url"
import { Button } from "../ui/button"
import { useSlideStepper } from "./slide-stepper"

interface OverviewLinkProps {
  href: string
  slideId: string
}

function useOpenOverview({ href, slideId }: OverviewLinkProps) {
  const router = useRouter()
  const step = useSlideStepper()?.currentStep ?? 0

  return useCallback(() => {
    router.push(overviewUrl(href, slideId, step))
  }, [href, router, slideId, step])
}

export function OverviewShortcut(props: OverviewLinkProps) {
  const open = useOpenOverview(props)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== "o" ||
        isTypingTarget(event.target) ||
        isKeyOwner(event.target)
      ) {
        return
      }

      event.preventDefault()
      open()
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

  return null
}

export function OverviewButton(props: OverviewLinkProps) {
  const open = useOpenOverview(props)

  return (
    <Button
      aria-label="Show all slides"
      className="border-border/70 bg-background/80 deck-dark:bg-background/80 text-muted-foreground hover:bg-accent/70 deck-dark:hover:bg-accent/70 hover:text-foreground backdrop-blur-sm"
      onClick={open}
      size="icon-sm"
      title="Show all slides (O)"
      type="button"
      variant="outline"
    >
      <LayoutGrid />
    </Button>
  )
}
