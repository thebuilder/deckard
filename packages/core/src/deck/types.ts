import type { ReactNode } from "react"

import type {
  CardFontWeight,
  SlideBackgroundMode,
  SlideFooterMode,
  SlideFooterModeInput,
  SlideHeaderMode,
  SlideLayoutMode,
  SlideMotionField,
  SlideMotionMode,
  SlideTransition,
} from "../types/slides"

export interface SlideMeta {
  background?: SlideBackgroundMode
  // false leaves the slide out of the count the counter, the presenter and the
  // share card show, for backup slides kept after the close.
  counted?: boolean
  footer?: SlideFooterModeInput
  header?: SlideHeaderMode
  layout?: SlideLayoutMode
  // "frozen" holds a motion background on its still frame. A slide with no
  // motion background is unaffected either way.
  motion?: SlideMotionMode
  notes?: string
  order?: number
  slug?: string
  stepCount?: number
  title?: string
  // How the deck moves onto this slide, and back off it.
  transition?: SlideTransition
}

export type SlideDefinition = Omit<SlideMeta, "order"> & {
  body: ReactNode
  sourcePath?: string
}

export type SlideComponent = () => ReactNode | Promise<ReactNode>

export interface SlideModule {
  default: SlideComponent
  meta?: SlideMeta
  notes?: string
}

export interface SlideDefaults {
  background: SlideBackgroundMode
  footer: SlideFooterModeInput
  header: SlideHeaderMode
  layout: SlideLayoutMode
  motion: SlideMotionMode
  transition: SlideTransition
}

export interface ResolvedSlide {
  // Set only when the author gave the slide a title. `title` carries the
  // generated fallback, which names a slide in chrome but must never render as
  // the slide's own heading.
  authoredTitle?: string
  background: SlideBackgroundMode
  body: ReactNode
  counted: boolean
  // The counted slides up to and including this one, and in the whole deck.
  // `number` stays the position, because ids, hrefs and the presenter flow
  // are keyed on it.
  countedNumber: number
  countedTotal: number
  footer: SlideFooterMode
  header: SlideHeaderMode
  href: string
  id: string
  index: number
  layout: SlideLayoutMode
  motion: SlideMotionMode
  notes?: string
  number: number
  slug?: string
  sourcePath?: string
  stepCount: number
  title: string
  transition: SlideTransition
}

// Crosses the server/client boundary and BroadcastChannel, so every field has to stay serializable.
export interface SlideSummary {
  authoredTitle?: string
  // Optional so a summary written by hand, such as a not-found page's, still
  // type-checks. Left off, the slide counts at its own position.
  counted?: boolean
  countedNumber?: number
  countedTotal?: number
  href: string
  id: string
  number: number
  stepCount: number
  title: string
  // Optional for the same reason. Left off, the slide arrives without one.
  transition?: SlideTransition
}

// What the overview needs to draw a slide's thumbnail. The body crosses to the
// client component as rendered output, the way a slide's children do.
export interface OverviewSlide extends SlideSummary {
  background: SlideBackgroundMode
  body: ReactNode
  footer: SlideFooterMode
  header: SlideHeaderMode
  layout: SlideLayoutMode
  notes?: string
}

// The logical coordinate space every slide is authored in. Crosses to client components, so it stays serializable.
export interface DeckCanvasConfig {
  fit: "contain"
  height: number
  margin: number
  mode: "fixed"
  width: number
}

export type SlideColorMode = "light" | "dark"

/** The four colors a share card paints with, in one color mode. Hex or `rgb()`: the card renderer does not read oklch or CSS variables. */
export interface SlideThemeCardColors {
  /** The strong detail: the rule beside the title. */
  accent: string
  background: string
  /** The slide title. */
  foreground: string
  /** The eyebrow and the footer line. */
  muted: string
}

// What the share card of every slide URL paints with. The card renderer reads
// no stylesheet, so this repeats the theme's palette as plain values, in both
// color modes. The card paints the theme's home mode, `homeColorMode(theme)`.
export interface SlideThemeCard {
  colors: Record<SlideColorMode, SlideThemeCardColors>
  /** The display face the title is set in, which the card fetches from Google Fonts as a static instance at build time. */
  font: {
    family: string
    uppercase?: boolean
    weight: CardFontWeight
  }
}

// Static deck styling. The class scopes the theme stylesheet to the canvas, so it never reaches the runtime UI.
// Crosses to client components, so it stays serializable: the motion map names
// shader fields rather than carrying one.
export interface SlideThemeAccent {
  dark: SlideThemeAccentColor
  light: SlideThemeAccentColor
}

export interface SlideThemeAccentColor {
  /** The accent as text, as hex: readable on the theme's background. */
  color: string
  /** The accent as an area, as hex: the color the deck picked, unless it would vanish into the background. */
  fill: string
  /** What text on `fill` is set in, as hex. */
  fillInk: string
  /** What text on an area of `color` is set in, as hex. */
  ink: string
}

// How much of a theme's artwork a slide shows. "quiet" keeps it to the edges of
// a slide, and "off" leaves type, color, and layout.
export type SlideThemeArt = "full" | "quiet" | "off"

export interface SlideTheme {
  // The deck's own accent, from customizeTheme. A theme ships without one.
  accent?: SlideThemeAccent
  // Painted as data-slide-art on the canvas. "full" when left out.
  art?: SlideThemeArt
  // The colors and face of the share card. A theme without one gets a neutral
  // grayscale card in the default face.
  card?: SlideThemeCard
  className: string
  colorModes: SlideColorMode[]
  defaultColorMode: SlideColorMode | "system"
  id: string
  // The background variants this theme paints in a canvas, keyed by the name a
  // deck writes as `background`. Everything else the theme paints in CSS.
  motion?: Record<string, SlideMotionField>
}

export interface DeckHeaderConfig {
  brand: string
  href: string
  // One line of standing detail beside the brand, rendered as written, so a deck
  // picks what it is and how it reads: "March 2026", "Rev. C", "Internal".
  meta?: string
  mode: SlideHeaderMode
}

export interface DeckFooterConfig {
  mode: SlideFooterModeInput
  // The bar across the footer edge showing how far into the deck a slide sits.
  // On unless a deck turns it off, and gone entirely rather than transparent, so
  // a theme cannot paint over the decision.
  progress?: boolean
}

export interface DeckRoutesConfig {
  // The page that shows every slide in a grid. Off until a deck names a path,
  // because the app has to carry the route file.
  overview?: false | string
  presenter?: false | string
  slides?: string
}

export interface DeckRoutes {
  overview: false | string
  presenter: false | string
  slides: string
}

export interface DeckConfig {
  canvas?: Partial<DeckCanvasConfig>
  description: string
  footer: DeckFooterConfig
  header: DeckHeaderConfig
  // The deck-wide default a slide overrides. "frozen" holds every motion
  // background in the deck on its still frame.
  motion?: SlideMotionMode
  routes?: DeckRoutesConfig
  slides: SlideDefinition[]
  theme?: SlideTheme
  title: string
  // The deck-wide default a slide overrides.
  transition?: SlideTransition
}

export interface Deck {
  canvas: DeckCanvasConfig
  description: string
  footer: DeckFooterConfig
  header: DeckHeaderConfig
  routes: DeckRoutes
  slides: ResolvedSlide[]
  theme: SlideTheme
  title: string
}

// Everything the shell needs from the deck. Crosses into client components, so it stays serializable.
export interface DeckPresentation {
  canvas: DeckCanvasConfig
  meta?: string
  overviewHref?: string
  presenterHref?: string
  showProgress: boolean
  theme: SlideTheme
  title: string
  titleHref: string
}
