import type { SlideMeta } from "@thebuilder/deckard-core"
import { OpenContentSlide } from "@/app/slides/blocks/templates"
import type { ChromePreset } from "@/deck/slides/interactive-demo-widget"
import { ChromePresetPlayground } from "@/deck/slides/interactive-demo-widget"

export const meta: SlideMeta = {
  background: "grid",
  slug: "interactive",
  title: "Interactive Slide",
}

export const notes = `This slide is its own module: metadata, notes, and an async Server Component in one file.

The buttons are a client component nested inside the slide. Click through the presets while you explain that only the widget ships JavaScript, the slide itself is HTML.

Point out that the preset list was awaited on the server before the slide rendered.`

const presetLoadDelayMs = 30

async function loadChromePresets(): Promise<ChromePreset[]> {
  await new Promise((resolve) => {
    setTimeout(resolve, presetLoadDelayMs)
  })

  return [
    {
      background: "default",
      footer: "visible",
      header: "auto",
      id: "talk",
      label: "Talk",
      layout: "default",
      summary:
        "The default frame. A header with the deck name and this slide, a counter and a progress line at the foot.",
    },
    {
      background: "spotlight",
      footer: "hidden",
      header: "visible",
      id: "breaker",
      label: "Breaker",
      layout: "default",
      summary:
        "For section breaks. The footer goes so one sentence carries the slide.",
    },
    {
      background: "none",
      footer: "hidden",
      header: "hidden",
      id: "film",
      label: "Film",
      layout: "fullscreen",
      summary:
        "All chrome off and the canvas handed to the media. Use it for trailers and launch shots.",
    },
  ]
}

export default async function InteractiveDemoSlide() {
  const presets = await loadChromePresets()

  return (
    <OpenContentSlide
      description="The slide stays a Server Component. The presets below are a client component nested inside it, so only that widget ships JavaScript."
      eyebrow="Interactive"
      title="Put the interactivity one level down"
    >
      <ChromePresetPlayground presets={presets} />
    </OpenContentSlide>
  )
}
