import { mkdir, readFile, writeFile } from "node:fs/promises"
import { stripTypeScriptTypes } from "node:module"
import path from "node:path"
import { chromium } from "playwright"
import {
  irisAtlasPath,
  irisReflection,
  irisSlides,
  irisStillPath,
  irisStillSeconds,
  irisThemes,
} from "../../docs/lib/hero-iris.ts"
import { themePreviewPath } from "../../docs/lib/slide-previews.ts"

/*
 * The landing page's hero: the atlas of slides the iris is made of, and the
 * still frame shown before it moves. The still is drawn by the page's own
 * shader. It reads the captures capture-doc-previews.ts writes, so it runs
 * after that script.
 */

const docsRoot = path.resolve(import.meta.dirname, "../../docs")
const docsPublic = path.join(docsRoot, "public")

const tile = { height: 144, width: 256 }
const stillSize = 1400

const captures = await Promise.all(
  irisSlides.flatMap((slide) =>
    irisThemes.map(async ({ mode, theme }) => {
      const file = path.join(docsPublic, themePreviewPath(theme, slide, mode))

      return `data:image/jpeg;base64,${(await readFile(file)).toString("base64")}`
    })
  )
)

const shader = stripTypeScriptTypes(
  await readFile(path.join(docsRoot, "components/hero/slide-iris.ts"), "utf8")
)

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})

async function writeImage(publicPath: string, dataUrl: string) {
  const file = path.join(docsPublic, publicPath)

  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(dataUrl.split(",")[1] ?? "", "base64"))
}

try {
  const page = await browser.newPage()
  const images = await page.evaluate(
    async ({
      columns,
      module,
      reflection,
      rows,
      seconds,
      size,
      sources,
      tileSize,
    }) => {
      const atlas = document.createElement("canvas")
      const pen = atlas.getContext("2d")

      if (!pen) {
        throw new Error("The page has no 2D canvas")
      }

      atlas.width = columns * tileSize.width
      atlas.height = rows * tileSize.height
      pen.imageSmoothingQuality = "high"

      await Promise.all(
        sources.map(async (source, index) => {
          const image = new Image()

          image.src = source
          await image.decode()
          pen.drawImage(
            image,
            (index % columns) * tileSize.width,
            Math.floor(index / columns) * tileSize.height,
            tileSize.width,
            tileSize.height
          )
        })
      )

      const slides = new Image()

      slides.src = atlas.toDataURL("image/webp", 0.8)
      await slides.decode()

      const url = URL.createObjectURL(
        new Blob([module], { type: "text/javascript" })
      )
      const { createSlideIris } = await import(url)
      const canvas = document.createElement("canvas")
      const iris = createSlideIris(canvas, slides, {
        columns,
        reflection,
        rows,
      })

      if (!iris) {
        throw new Error("The iris shader did not compile")
      }

      iris.resize(size)
      iris.render(seconds)

      return { atlas: slides.src, still: canvas.toDataURL("image/webp", 0.82) }
    },
    {
      columns: irisThemes.length,
      module: shader,
      reflection: irisReflection,
      rows: irisSlides.length,
      seconds: irisStillSeconds,
      size: stillSize,
      sources: captures,
      tileSize: tile,
    }
  )

  await writeImage(irisAtlasPath, images.atlas)
  await writeImage(irisStillPath, images.still)
} finally {
  await browser.close()
}

console.log(`Wrote the hero iris to ${path.join(docsPublic, "hero")}`)
