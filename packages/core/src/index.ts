export { resolveCanvas } from "./deck/canvas"
export { captureAttribute, isCapturing } from "./deck/capture"
export type { ThemeCustomization } from "./deck/customize-theme"
export { customizeTheme, slideThemeArtLevels } from "./deck/customize-theme"
export { defineDeck } from "./deck/define-deck"
export { isPdfExport, pdfExportColorMode } from "./deck/pdf-export"
export {
  getSlideById,
  normalizeFooterMode,
  resolveSlides,
} from "./deck/resolve-slides"
export { deckSiteUrl } from "./deck/site-url"
export {
  toOverviewSlides,
  toSlideSummaries,
  toSlideSummary,
} from "./deck/slide-summary"
export type { ResolvedBackground } from "./deck/theme"
export {
  canSwitchColorMode,
  forcedColorMode,
  homeColorMode,
  motionField,
  resolveBackground,
  resolveTheme,
  toDeckPresentation,
} from "./deck/theme"
export type {
  Deck,
  DeckCanvasConfig,
  DeckConfig,
  DeckFooterConfig,
  DeckHeaderConfig,
  DeckPresentation,
  DeckRoutes,
  DeckRoutesConfig,
  OverviewSlide,
  ResolvedSlide,
  SlideColorMode,
  SlideComponent,
  SlideDefaults,
  SlideDefinition,
  SlideMeta,
  SlideModule,
  SlideSummary,
  SlideTheme,
  SlideThemeAccent,
  SlideThemeAccentColor,
  SlideThemeArt,
  SlideThemeCard,
  SlideThemeCardColors,
} from "./deck/types"
export type {
  PresenterChannelMessage,
  PresenterPreviewState,
  PresenterSlideState,
} from "./types/presenter"
export { PRESENTER_CHANNEL_NAME } from "./types/presenter"
export type {
  BuiltInSlideBackgroundMode,
  BuiltInSlideStepEffect,
  BuiltInSlideTransition,
  CardFontWeight,
  PaintedSlideBackgroundMode,
  SlideBackgroundMode,
  SlideBackgroundRole,
  SlideFooterMode,
  SlideFooterModeInput,
  SlideHeaderMode,
  SlideLayoutMode,
  SlideMotionField,
  SlideMotionMode,
  SlideStepEffect,
  SlideTransition,
} from "./types/slides"
export {
  cardFontWeights,
  slideBackgroundModes,
  slideBackgroundRoles,
  slideMotionFields,
  slideStepEffects,
  slideTransitions,
} from "./types/slides"
