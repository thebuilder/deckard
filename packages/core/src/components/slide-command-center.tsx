"use client"

import { List } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { slideCountLabel } from "../deck/slide-summary"
import type { SlideSummary } from "../deck/types"
import { Button } from "../ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "../ui/command"

import { useSlideStepper } from "./slide-stepper"

interface SlideCommandCenterProps {
  currentNumber: number
  deckTitle: string
  onOpenChange?: (isOpen: boolean) => void
  slides: SlideSummary[]
}

function SlideCommandOption({
  slide,
  isCurrent,
  onSelect,
}: {
  slide: SlideSummary
  isCurrent: boolean
  onSelect: (href: string) => void
}) {
  const handleSelect = useCallback(() => {
    onSelect(slide.href)
  }, [onSelect, slide.href])

  return (
    <CommandItem
      onSelect={handleSelect}
      value={`${slide.number} ${slide.title} ${slide.id}`}
    >
      <span className="text-muted-foreground inline-flex min-w-10 tabular-nums">
        {slideCountLabel(slide, 2)}
      </span>
      <span className="truncate">{slide.title}</span>
      <span className="text-muted-foreground hidden truncate text-xs md:inline">
        {slide.id}
      </span>
      {isCurrent ? <CommandShortcut>Current</CommandShortcut> : null}
    </CommandItem>
  )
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
        className="border-border/70 bg-background/80 dark:bg-background/80 text-muted-foreground hover:bg-accent/70 dark:hover:bg-accent/70 hover:text-foreground backdrop-blur-sm"
        onClick={openDialog}
        size="icon-sm"
        title="Go to slide (Cmd K)"
        type="button"
        variant="outline"
      >
        <List />
      </Button>

      <CommandDialog
        className="sm:max-w-lg"
        description="Jump to any slide by number or title."
        onOpenChange={setIsOpen}
        open={isOpen}
        title={deckTitle}
      >
        <Command label="Go to slide">
          <CommandInput placeholder="Go to slide by number, title, or id..." />
          <CommandList>
            <CommandEmpty>No slides found.</CommandEmpty>
            <CommandGroup heading="Slides">
              {slides.map((slide) => (
                <SlideCommandOption
                  isCurrent={slide.number === currentNumber}
                  key={slide.href}
                  onSelect={goToSlide}
                  slide={slide}
                />
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
