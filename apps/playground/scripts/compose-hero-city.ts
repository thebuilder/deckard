import path from "node:path"
import {
  cityStillPath,
  cityStillShapes,
  cityStills,
} from "../../docs/lib/hero-city.ts"
import type { PreviewColorMode } from "../../docs/lib/slide-previews.ts"
import { launchCityBrowser } from "./draw-city.ts"
import { writeAvif } from "./write-avif.ts"

/*
 * The pictures of the landing page's city, which the page shows where the scene
 * does not run. They show the captures capture-doc-previews.ts writes, so this
 * runs after that script.
 */

const docsPublic = path.resolve(import.meta.dirname, "../../docs/public")

/* AVIF keeps the rain and the small windows at a fraction of the size of other
 * formats. */
const stillQuality = 58

const colorModes: PreviewColorMode[] = ["light", "dark"]

const stills = colorModes.flatMap((mode) =>
  cityStillShapes.map((shape) => ({
    file: cityStillPath(mode, shape),
    picture: { ...cityStills[shape], mode },
  }))
)

const packing: Promise<void>[] = []
const browser = await launchCityBrowser()

try {
  for (const { file, picture } of stills) {
    // biome-ignore lint/performance/noAwaitInLoops: one scene already uses every core
    const drawn = await browser.draw(picture)

    /* The next picture can be drawn while this one is packed. */
    packing.push(writeAvif(drawn, path.join(docsPublic, file), stillQuality))
  }

  await Promise.all(packing)
} finally {
  await browser.close()
}

console.log(
  `Wrote ${stills.length} pictures of the city to ${path.join(docsPublic, "hero")}`
)
