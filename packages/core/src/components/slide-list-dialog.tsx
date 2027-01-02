"use client"

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command"
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { SearchIcon } from "lucide-react"
import { slideCountLabel } from "../deck/slide-summary"
import type { SlideSummary } from "../deck/types"

export interface SlideListDialogProps {
  currentNumber: number
  deckTitle: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onSelect: (href: string) => void
  slides: SlideSummary[]
}

const separators = /[^\p{L}\p{N}]+/u

function wordsOf(text: string): string[] {
  return text.toLowerCase().split(separators).filter(Boolean)
}

// Every word typed has to start a word of the slide. The list keeps deck order
// and Enter takes the first match, so a looser search would put an early slide
// with the same letters in it ahead of the one meant.
function matchesSlide(slide: { label: string }, query: string): boolean {
  const words = wordsOf(slide.label)

  return wordsOf(query).every((typed) =>
    words.some((word) => word.startsWith(typed))
  )
}

/**
 * The slide list in its dialog, in a module of its own so the page shows its
 * slide before it loads the dialog and the search.
 */
export default function SlideListDialog({
  currentNumber,
  deckTitle,
  isOpen,
  onOpenChange,
  onSelect,
  slides,
}: SlideListDialogProps) {
  // In the body, because a deck may hide the controls this opens from.
  return (
    <Dialog container={document.body} onOpenChange={onOpenChange} open={isOpen}>
      <DialogBackdrop data-deck-slide-list-backdrop="" />
      <DialogContent data-deck-slide-list="">
        <DialogTitle className="sr-only">{deckTitle}</DialogTitle>
        <Command filter={matchesSlide} onAction={onSelect}>
          <div data-deck-slide-list-search="">
            <SearchIcon aria-hidden="true" size={16} />
            <CommandInput
              aria-label="Go to slide"
              placeholder="Go to slide by number, title, or id..."
            />
          </div>
          <CommandEmpty>No slides found.</CommandEmpty>
          <CommandList>
            {slides.map((slide) => (
              <CommandItem
                key={slide.href}
                label={`${slide.number} ${slide.title} ${slide.id}`}
                value={slide.href}
              >
                <span data-deck-slide-list-number="">
                  {slideCountLabel(slide, 2)}
                </span>
                <span data-deck-slide-list-title="">{slide.title}</span>
                <span data-deck-slide-list-id="">{slide.id}</span>
                {slide.number === currentNumber ? (
                  <span data-deck-slide-list-current="">Current</span>
                ) : null}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
