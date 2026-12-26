import type { SlideMeta } from "@thebuilder/deckard-core"
import { OpenContentSlide } from "@/app/slides/blocks/templates"
import type { ChromePreset } from "@/deck/slides/interactive-demo-widget"
import { ChromePresetPlayground } from "@/deck/slides/interactive-demo-widget"

export const meta: SlideMeta = {
  background: "grid",
  slug: "interactive",
  title: "Interactive widgets",
}

export const notes = `Click through the presets. Each one is a set of frame fields a slide can use.

The buttons are a client component. The slide around them is rendered on the server.`

const presets: ChromePreset[] = [
  {
    background: "default",
    footer: "visible",
    header: "auto",
    id: "talk",
    label: "Talk",
    layout: "default",
    summary:
      "The default frame, with a header, a slide counter, and a progress line.",
  },
  {
    background: "spotlight",
    footer: "hidden",
    header: "visible",
    id: "breaker",
    label: "Breaker",
    layout: "default",
    summary: "For section breaks. The footer is hidden.",
  },
  {
    background: "none",
    footer: "hidden",
    header: "hidden",
    id: "film",
    label: "Film",
    layout: "fullscreen",
    summary:
      "For video and full-bleed images. The header and footer are hidden.",
  },
]

export default function InteractiveDemoSlide() {
  return (
    <OpenContentSlide
      description="The slide is a Server Component. The preset picker inside it is a client component."
      title="Interactive widgets on a slide"
    >
      <ChromePresetPlayground presets={presets} />
    </OpenContentSlide>
  )
}
