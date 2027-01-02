"use client"

import { useShortcut } from "@ui-sdk/react/shortcuts"
import { LayoutGrid } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { isKeyOwner } from "../../lib/event-target"
import { overviewUrl } from "../../lib/overview-url"
import { useSlideStepper } from "../slide/slide-stepper"
import { ControlButton } from "./control-button"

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

  // UI SDK knows its own dialogs, and a slide may hold one of another kind.
  useShortcut("o", open, { when: () => !isKeyOwner(document.activeElement) })

  return null
}

export function OverviewButton(props: OverviewLinkProps) {
  const open = useOpenOverview(props)

  return (
    <ControlButton label="Show all slides" onClick={open} shortcut="o">
      <LayoutGrid />
    </ControlButton>
  )
}
