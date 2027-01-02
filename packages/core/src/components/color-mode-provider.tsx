"use client"

import { useShortcut } from "@ui-sdk/react/shortcuts"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"
import type { ReactNode } from "react"
import { useCallback } from "react"

import type { SlideColorMode, SlideTheme } from "../deck/types"

// Light/dark only. The deck theme is static config and never switches at runtime.
// forcedColorMode pins the mode for a render that has to be one of them, the PDF
// export above all: without it a theme defaulting to dark answers a light export
// in dark, because the default beats the operating system preference.
function ColorModeProvider({
  children,
  forcedColorMode,
  theme,
}: {
  children: ReactNode
  forcedColorMode?: SlideColorMode
  theme: SlideTheme
}) {
  const switchable = theme.colorModes.length > 1

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={theme.defaultColorMode}
      disableTransitionOnChange
      enableSystem={switchable}
      forcedTheme={forcedColorMode}
    >
      {switchable && !forcedColorMode ? <ColorModeHotkey /> : null}
      {children}
    </NextThemesProvider>
  )
}

function ColorModeHotkey() {
  const { resolvedTheme, setTheme } = useTheme()

  const toggle = useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }, [resolvedTheme, setTheme])

  useShortcut("d", toggle)

  return null
}

export { ColorModeProvider }
