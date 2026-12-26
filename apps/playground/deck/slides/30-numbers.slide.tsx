import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import type { SlideMeta } from "@thebuilder/deckard-core"
import { themeIds } from "@thebuilder/deckard-themes/ids"
import { StatGrid } from "@/app/slides/blocks/metrics"
import { OpenContentSlide } from "@/app/slides/blocks/templates"

export const meta: SlideMeta = {
  order: 30,
  slug: "numbers",
  title: "Numbers",
}

export const notes = `The deck counts its own slides, the block files, and the built-in themes, so these figures stay right when one is added.

The bar under the first figure is the share of slides that have a file of their own.`

/* Slides prerender, so this reads the directory during the build. */
function countBlockFamilies() {
  return fs
    .readdirSync(path.join(process.cwd(), "app/slides/blocks"))
    .filter((entry) => entry.endsWith(".tsx")).length
}

export default async function NumbersSlide() {
  /*
   * Loaded here rather than imported at the top: deck/slides.tsx globs this
   * file, so a static import back to it would be a cycle. By the time a slide
   * renders, the array it belongs to is built.
   */
  const { slides } = await import("@/deck/slides")
  const inOwnFile = slides.filter((slide) => slide.sourcePath).length
  const blockFamilies = countBlockFamilies()

  return (
    <OpenContentSlide title="This deck in numbers">
      <StatGrid
        items={[
          {
            caption: "slides, and the share of them with a file of their own",
            meter: inOwnFile / slides.length,
            value: String(slides.length),
          },
          {
            caption: "built-in themes",
            value: String(themeIds.length),
          },
          {
            caption: "block files in app/slides/blocks",
            value: String(blockFamilies),
          },
        ]}
      />
    </OpenContentSlide>
  )
}
