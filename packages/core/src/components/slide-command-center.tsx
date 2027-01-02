"use client"

import { List } from "lucide-react"
import { useRouter } from "next/navigation"
import type { ComponentType } from "react"
import { useCallback, useEffect, useState } from "react"
import type { SlideSummary } from "../deck/types"
import { Button } from "../ui/button"

import type { SlideListDialogProps } from "./slide-list-dialog"
import { useSlideStepper } from "./slide-stepper"

interface SlideCommandCenterProps {
  currentNumber: number
  deckTitle: string
  onOpenChange?: (isOpen: boolean) => void
  slides: SlideSummary[]
}

export function SlideCommandCenter({
  currentNumber,
  deckTitle,
  onOpenChange,
  slides,
}: SlideCommandCenterProps) {
  const router = useRouter()
  const stepper = useSlideStepper()
  const [isOpen, setIsOpen] = useState(false)
  const [SlideListDialog, setSlideListDialog] =
    useState<ComponentType<SlideListDialogProps> | null>(null)

  // Fetched once the slide is up, so the list opens without a wait and keeps
  // opening when the network drops mid-talk. A failed load closes the list, and
  // opening it again tries once more.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isOpen is what asks again
  useEffect(() => {
    let isMounted = true

    if (!SlideListDialog) {
      import("./slide-list-dialog").then(
        (module) => {
          if (isMounted) {
            setSlideListDialog(() => module.default)
          }
        },
        () => {
          if (isMounted) {
            setIsOpen(false)
          }
        }
      )
    }

    return () => {
      isMounted = false
    }
  }, [SlideListDialog, isOpen])

  useEffect(() => {
    onOpenChange?.(isOpen)
  }, [isOpen, onOpenChange])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isCommandShortcut =
        event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)

      if (!isCommandShortcut) {
        return
      }

      event.preventDefault()
      setIsOpen((open) => !open)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Someone who opens the list starts typing at once. Until it is there to take
  // the keys, a letter would reach the deck as a shortcut.
  const isWaiting = isOpen && !SlideListDialog

  useEffect(() => {
    if (!isWaiting) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      event.preventDefault()
      event.stopImmediatePropagation()

      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [isWaiting])

  const openDialog = useCallback(() => {
    setIsOpen(true)
  }, [])

  const goToSlide = useCallback(
    (href: string) => {
      setIsOpen(false)

      if (stepper && !stepper.isReadOnly) {
        stepper.goTo(href)
      } else {
        router.push(href)
      }
    },
    [router, stepper]
  )

  return (
    <>
      <Button
        aria-label="Go to slide"
        className="border-border/70 bg-background/80 deck-dark:bg-background/80 text-muted-foreground hover:bg-accent/70 deck-dark:hover:bg-accent/70 hover:text-foreground backdrop-blur-sm"
        onClick={openDialog}
        size="icon-sm"
        title="Go to slide (Cmd K)"
        type="button"
        variant="outline"
      >
        <List />
      </Button>

      {SlideListDialog ? (
        <SlideListDialog
          currentNumber={currentNumber}
          deckTitle={deckTitle}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          onSelect={goToSlide}
          slides={slides}
        />
      ) : null}
    </>
  )
}
