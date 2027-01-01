import type { SlideTheme } from "@thebuilder/deckard-core"

import { cardColors, cardFontFamily } from "./card-colors"

import "./theme.css"

export const nexus = {
  card: {
    colors: cardColors,
    font: { family: cardFontFamily, weight: 300 },
  },
  className: "nexus-theme",
  colorModes: ["light", "dark"],
  defaultColorMode: "dark",
  id: "nexus",
} satisfies SlideTheme
