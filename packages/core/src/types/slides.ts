export type SlideHeaderMode = "hidden" | "visible" | "auto"
export type SlideFooterMode = "hidden" | "visible"

// "counter" named the footer that carried the counter but no navigation buttons.
// The buttons moved to the deck controls, so every visible footer is that footer now.
export type SlideFooterModeInput = SlideFooterMode | "counter"

export type SlideLayoutMode = "default" | "fullscreen"

// "accent" is the inverted statement slide every source template carries: the
// canvas floods with the theme accent and the ink flips, which is a paint job
// rather than a layout, so it rides here with the other background variants.
export const slideBackgroundModes = [
  "accent",
  "default",
  "grid",
  "none",
  "spotlight",
] as const

export type PaintedSlideBackgroundMode = (typeof slideBackgroundModes)[number]

// Roles name the moment a slide is, not how it looks, so a deck can mark its
// cover and its section breaks once and keep them across a theme swap. A theme
// that paints a role in `motion` shows its field. Every other theme renders the
// variant the role maps to here.
export const slideBackgroundRoles = {
  breaker: "spotlight",
  closing: "accent",
  hero: "default",
  statement: "default",
} as const satisfies Record<string, PaintedSlideBackgroundMode>

export type SlideBackgroundRole = keyof typeof slideBackgroundRoles

export type BuiltInSlideBackgroundMode =
  PaintedSlideBackgroundMode | SlideBackgroundRole

// A theme may name backgrounds of its own and paint them from its stylesheet or
// with a motion field, so a deck is not held to the list above. `deckard
// validate` is what catches the misspelling this widening allows through.
export type SlideBackgroundMode =
  BuiltInSlideBackgroundMode | (string & NonNullable<unknown>)

// A deck that asks for a still frame gets the same still frame every time, not
// whatever the last frame happened to be.
export type SlideMotionMode = "auto" | "frozen"

// How the deck moves onto a slide. A deck names its own by writing the rules
// for it, so the list below holds the ones the runtime styles.
export const slideTransitions = ["none", "fade", "push"] as const

export type BuiltInSlideTransition = (typeof slideTransitions)[number]

export type SlideTransition =
  BuiltInSlideTransition | (string & NonNullable<unknown>)

// How a SlideStep arrives. A deck names its own here too.
export const slideStepEffects = [
  "fade",
  "rise",
  "scale",
  "blur",
  "none",
] as const

export type BuiltInSlideStepEffect = (typeof slideStepEffects)[number]

export type SlideStepEffect =
  BuiltInSlideStepEffect | (string & NonNullable<unknown>)

// The three programs the motion background paints: a soft curtain of light
// along the bottom edge, an undulating horizontal band, and a soft noise wash.
export const slideMotionFields = ["aurora", "waves", "wash"] as const

export type SlideMotionField = (typeof slideMotionFields)[number]

// The weights a share card can set its display face in: the static instances
// the card fetches.
export const cardFontWeights = [
  100, 200, 300, 400, 500, 600, 700, 800, 900,
] as const

export type CardFontWeight = (typeof cardFontWeights)[number]
