import { resolveCanvas } from "@thebuilder/deckard-core"
import type { ThemePreviewSlide } from "./slide-previews"

/* The canvas a deck renders at, read from the runtime rather than typed here,
 * so the copy and the previews move together if the default ever changes. */
export const canvas = resolveCanvas()

interface DemoStep {
  /* 1-based line numbers into demoCode, computed below. */
  from: number
  label: string
  slide: ThemePreviewSlide
  summary: string
  to: number
}

const head = `import type { SlideDefinition } from "@thebuilder/deckard-core"
import {
  BreakerSlide,
  CardGrid,
  HeroSlide,
  OpenContentSlide,
  StatGrid,
} from "@/app/slides/blocks"

export const slides: SlideDefinition[] = [`

/*
 * The example deck's own slides, trimmed to the props that show on the canvas.
 * Each entry is the code a step lights, and the picture beside it is that
 * slide captured from the playground.
 */
const entries: Array<Omit<DemoStep, "from" | "to"> & { code: string }> = [
  {
    code: `  {
    slug: "opening",
    title: "What we shipped in Q1",
    background: "hero",
    notes: "Two results. Checkout first.",
    body: (
      <HeroSlide
        description="The new checkout is live, and CI runs take half as long."
        meta={["Engineering all-hands", "Priya Nair", "2 April"]}
      />
    ),
  },`,
    label: "Opening",
    slide: "opening",
    summary:
      "HeroSlide shows the slide's title. The notes appear only in the presenter window.",
  },
  {
    code: `  {
    slug: "figures",
    title: "Delivery numbers",
    body: (
      <OpenContentSlide>
        <StatGrid items={figures} />
      </OpenContentSlide>
    ),
  },`,
    label: "Numbers",
    slide: "figures",
    summary: "A stat grid on an open slide. The figures are an array.",
  },
  {
    code: `  {
    slug: "decision",
    title: "How we ship now",
    body: (
      <OpenContentSlide>
        <CardGrid columns={3} items={decisions} />
      </OpenContentSlide>
    ),
  },`,
    label: "Decision",
    slide: "decision",
    summary: "The same layout with a card grid.",
  },
  {
    code: `  {
    slug: "close",
    title: "Q2 starts with refunds",
    background: "closing",
    body: <BreakerSlide description={nextStep} />,
  },`,
    label: "Closing",
    slide: "close",
    summary: "A section divider on the theme's closing background.",
  },
]

function lineCount(text: string) {
  return text.split("\n").length
}

export const demoCode = [head, ...entries.map((entry) => entry.code), "]"].join(
  "\n"
)

let nextLine = lineCount(head) + 1

export const demoSteps: DemoStep[] = entries.map(({ code, ...step }) => {
  const from = nextLine

  nextLine += lineCount(code)

  return { ...step, from, to: nextLine - 1 }
})

/* The feature deck's slides the code demo walks through, by slug. */
export const codeDemoSteps = [
  { label: "Fetch", slide: "code-move" },
  { label: "Loading state", slide: "code-move-loading" },
  { label: "Suspense", slide: "code-move-suspense" },
] as const

/* The command under the hero, and the same start as a prompt for an agent. */
export const installCode = {
  agent:
    "Set up a new Deckard presentation in ./my-talk with npx @thebuilder/deckard-cli init",
  terminal: "npx @thebuilder/deckard-cli init my-talk",
} as const

export const cliCode = `npx deckard check-overflow       # lists the slides that lose content
npx deckard screenshots --sheet  # every slide in one image
npx deckard export pdf           # one page per slide`

export const skillCode = "npx skills add thebuilder/deckard"

/* The patterns the landing page shows. The pattern guide shows all of them. */
export const landingPatterns = [
  "Opener",
  "Argument",
  "Option comparison",
  "Key figures",
  "Roadmap",
  "Image and context",
] as const
