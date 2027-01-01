"use client"

import type {
  DeckPresentation,
  SlideFooterMode,
  SlideHeaderMode,
  SlideTheme,
  SlideThemeArt,
} from "@thebuilder/deckard-core"
import { customizeTheme, slideThemeArtLevels } from "@thebuilder/deckard-core"
import { useMemo, useSyncExternalStore } from "react"

/*
 * What a reader may change about the deck besides its theme and color mode. The
 * docs site posts these with its `deckard:view` message, and `?accent=0b5fff`,
 * `?art=quiet`, `?header=off`, `?footer=off` and `?progress=off` open a slide
 * with them. An option nothing has set leaves the deck's own value.
 */
interface DeckOptions {
  accent?: string
  art?: SlideThemeArt
  footer?: boolean
  header?: boolean
  progress?: boolean
}

const switches = ["footer", "header", "progress"] as const
const optionNames = ["accent", "art", ...switches] as const
const accentPattern = /^#?([\da-f]{6})$/iu
const noOptions: DeckOptions = {}

let options = noOptions
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function getOptions() {
  return options
}

function getServerOptions() {
  return noOptions
}

function readSwitch(value: unknown) {
  if (value === true || value === "on") {
    return true
  }

  return value === false || value === "off" ? false : undefined
}

/** The options a message or a query names. An empty value goes back to the deck's own, and one nothing knows is dropped. */
function parseOptions(source: Record<string, unknown>): DeckOptions {
  const parsed: DeckOptions = {}

  if ("accent" in source) {
    const accent = accentPattern.exec(String(source.accent ?? ""))?.[1]

    parsed.accent = accent ? `#${accent.toLowerCase()}` : undefined
  }

  if ("art" in source) {
    parsed.art = slideThemeArtLevels.find((level) => level === source.art)
  }

  for (const name of switches) {
    if (name in source) {
      parsed[name] = readSwitch(source[name])
    }
  }

  return parsed
}

export function updateDeckOptions(source: Record<string, unknown>) {
  const next = { ...options, ...parseOptions(source) }

  if (optionNames.every((name) => next[name] === options[name])) {
    return
  }

  options = next

  for (const listener of listeners) {
    listener()
  }
}

function useDeckOptions() {
  return useSyncExternalStore(subscribe, getOptions, getServerOptions)
}

/** The deck under the theme and the options the reader picked. */
export function useCustomizedDeck(
  deck: DeckPresentation,
  theme: SlideTheme
): DeckPresentation {
  const { accent, art, progress } = useDeckOptions()

  return useMemo(
    () => ({
      ...deck,
      showProgress: progress ?? deck.showProgress,
      theme: customizeTheme(theme, { accent, art }),
    }),
    [accent, art, deck, progress, theme]
  )
}

/** The chrome a slide asked for, unless the reader turned it on or off. */
export function useChromeModes(
  header: SlideHeaderMode | undefined,
  footer: SlideFooterMode | undefined
) {
  const picked = useDeckOptions()

  return {
    footerMode: picked.footer === false ? "hidden" : footer,
    headerMode: picked.header === false ? "hidden" : header,
  } satisfies { footerMode?: SlideFooterMode; headerMode?: SlideHeaderMode }
}
