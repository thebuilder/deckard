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
import { useShortcut } from "@ui-sdk/react/shortcuts"
import { SearchIcon } from "lucide-react"
import type { KeyboardEvent } from "react"
import { useCallback, useMemo, useRef } from "react"
import { slideCountLabel } from "../../deck/slide-summary"
import type { SlideSummary } from "../../deck/types"

export interface SlideListDialogProps {
  currentNumber: number
  deckTitle: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onSelect: (href: string) => void
  slides: SlideSummary[]
}

const separators = /[^\p{L}\p{N}]+/u
const apostrophes = /['\u2019]/gu
const digits = /^\d+$/u

function searchText(slide: SlideSummary) {
  return `${slide.number} ${slide.title} ${slide.id}`
}

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(apostrophes, "")
    .split(separators)
    .filter(Boolean)
}

// The list keeps deck order and Enter takes the first match, so the search is
// strict first: a number in the deck finds that slide, and every word typed has
// to start a word of the slide. Only when that finds nothing does it look inside
// words, which is also how text written without spaces is found.
function createSlideFilter(slides: SlideSummary[]) {
  const texts = slides.map(searchText)

  function startsWords(text: string, typed: string[]) {
    const words = wordsOf(text)

    return typed.every((part) => words.some((word) => word.startsWith(part)))
  }

  function matcherFor(query: string): (text: string) => boolean {
    const trimmed = query.trim()

    if (digits.test(trimmed) && Number(trimmed) <= slides.length) {
      return (text) => text.startsWith(String(Number(trimmed)))
    }

    const typed = wordsOf(query)

    if (texts.some((text) => startsWords(text, typed))) {
      return (text) => startsWords(text, typed)
    }

    return (text) => {
      const joined = wordsOf(text).join(" ")

      return typed.every((part) => joined.includes(part))
    }
  }

  let last: { matches: (text: string) => boolean; query: string } | undefined

  return ({ label }: { label: string }, query: string) => {
    if (last?.query !== query) {
      last = { matches: matcherFor(query), query }
    }

    return last.matches(label)
  }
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
  const filter = useMemo(() => createSlideFilter(slides), [slides])

  const content = useRef<HTMLDivElement>(null)

  // The page's own shortcuts pause while the list is open.
  useShortcut("mod+k", () => onOpenChange(false), { layer: content })

  // One press closes the list, with or without something typed in it.
  const closeOnEscape = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.nativeEvent.isComposing) {
        event.preventDefault()
        onOpenChange(false)
      }
    },
    [onOpenChange]
  )

  // In the body, because a deck may hide the controls this opens from.
  return (
    <Dialog container={document.body} onOpenChange={onOpenChange} open={isOpen}>
      <DialogBackdrop data-deck-slide-list-backdrop="" />
      <DialogContent data-deck-page="" data-deck-slide-list="" ref={content}>
        <DialogTitle data-deck-hidden-text="">{deckTitle}</DialogTitle>
        <Command filter={filter} onAction={onSelect}>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: CommandInput renders the input */}
          <label data-deck-slide-list-search="">
            <SearchIcon aria-hidden="true" size={16} />
            <CommandInput
              aria-label="Go to slide"
              onKeyDown={closeOnEscape}
              placeholder="Go to slide by number, title, or id..."
            />
          </label>
          <CommandEmpty>No slides found.</CommandEmpty>
          <CommandList>
            {slides.map((slide) => (
              <CommandItem
                key={slide.href}
                label={searchText(slide)}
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
