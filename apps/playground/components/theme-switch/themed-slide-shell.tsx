"use client"

import { SlideShell } from "@thebuilder/deckard-core/components"
import type { ComponentProps } from "react"
import { DeckNavigationMessages } from "./deck-navigation-messages"
import { useChromeModes, useCustomizedDeck } from "./deck-options"
import { ThemeSwitchBoundary, useDeckTheme } from "./deck-theme"
import { DeckThemePicker, DeckThemeSelect } from "./deck-theme-picker"

type ThemedSlideShellProps = ComponentProps<typeof SlideShell> & {
  /** Off for a PDF build, which renders the theme deck.ts names and no chrome. */
  themeSwitchEnabled: boolean
}

/*
 * A deck has one theme and this does not change that: deck.ts hands the shell
 * its theme, and the playground swaps the value on the way in so a reader can
 * see the same deck under another built-in. Nothing here reaches the deck
 * model, the CLI, or a scaffolded app.
 */
export function ThemedSlideShell({
  children,
  themeSwitchEnabled,
  ...props
}: ThemedSlideShellProps) {
  const deckTheme = props.deck.theme
  const theme = useDeckTheme(deckTheme)
  const deck = useCustomizedDeck(props.deck, theme)
  const { footerMode, headerMode } = useChromeModes(
    props.headerMode,
    props.footerMode
  )

  return (
    <>
      <SlideShell
        {...props}
        controlsAccessory={
          themeSwitchEnabled ? (
            <>
              <DeckNavigationMessages
                slide={props.slide}
                slides={props.slides}
              />
              <DeckThemeSelect deckTheme={deckTheme} />
            </>
          ) : null
        }
        deck={deck}
        footerMode={footerMode}
        headerMode={headerMode}
      >
        {children}
      </SlideShell>

      {themeSwitchEnabled ? (
        <>
          <ThemeSwitchBoundary />
          <DeckThemePicker deckTheme={deckTheme} />
        </>
      ) : null}
    </>
  )
}
