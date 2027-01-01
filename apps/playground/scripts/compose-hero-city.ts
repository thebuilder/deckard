import { mkdir, readFile, writeFile } from "node:fs/promises"
import { stripTypeScriptTypes } from "node:module"
import path from "node:path"
import type { Browser, Page } from "playwright"
import { chromium } from "playwright"
import {
  citySocialPath,
  cityStillPath,
  cityStillShapes,
  cityStills,
} from "../../docs/lib/hero-city.ts"
import type { PreviewColorMode } from "../../docs/lib/slide-previews.ts"

/*
 * The pictures of the landing page's city: the stills the page shows before the
 * scene runs, and the one behind the text of the share card. The page's own
 * scene draws them. It shows the captures capture-doc-previews.ts writes, so
 * this runs after that script.
 */

const docsRoot = path.resolve(import.meta.dirname, "../../docs")
const docsPublic = path.join(docsRoot, "public")
const threeBuild = path.join(docsRoot, "node_modules/three/build")

/* Nothing listens here. The browser asks, and this script answers. */
const origin = "http://localhost"
const sceneUrl = new URL("components/hero/city/scene.ts", origin).href
const emptyPage = `<!doctype html>
<script type="importmap">{"imports":{"three":"/three/three.module.js"}}</script>`

interface Picture {
  /* The box around the text, as the scene takes it. */
  copy: { bottom: number; right: number; top: number }
  file: string
  height: number
  isSocial: boolean
  mode: PreviewColorMode
  /* The width of the file. */
  pixels: number
  quality: number
  /* How long the traffic runs before the picture is taken. */
  seconds: number
  width: number
}

const colorModes: PreviewColorMode[] = ["light", "dark"]

const stills = colorModes.flatMap((mode) =>
  cityStillShapes.map(
    (shape): Picture => ({
      ...cityStills[shape],
      file: cityStillPath(mode, shape),
      isSocial: false,
      mode,
      quality: 0.58,
      seconds: 0,
    })
  )
)

/* The card has its brand row where the page has the sky, so the box starts
 * above that row and the near wall fills the whole left side. Its slide is the
 * first of the dark deck. */
const social: Picture = {
  copy: { bottom: 572, right: 560, top: 34 },
  file: citySocialPath,
  height: 630,
  isSocial: true,
  mode: "dark",
  pixels: 1200,
  quality: 0.86,
  seconds: 2,
  width: 1200,
}

function contentTypeOf(file: string) {
  return file.endsWith(".jpg") ? "image/jpeg" : "text/javascript"
}

async function readServed(pathname: string) {
  if (pathname.startsWith("/three/")) {
    return readFile(path.join(threeBuild, path.basename(pathname)))
  }

  if (pathname.endsWith(".ts")) {
    return stripTypeScriptTypes(
      await readFile(path.join(docsRoot, pathname), "utf8")
    )
  }

  return readFile(path.join(docsPublic, pathname))
}

async function serveDocs(page: Page) {
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname === "/") {
      await route.fulfill({ body: emptyPage, contentType: "text/html" })

      return
    }

    try {
      await route.fulfill({
        body: await readServed(pathname),
        contentType: contentTypeOf(pathname),
      })
    } catch {
      await route.fulfill({ body: `No file for ${pathname}`, status: 404 })
    }
  })
}

/* Runs in the browser, and returns the picture as a data URL. */
async function drawPicture(picture: Picture & { sceneUrl: string }) {
  const {
    createCity,
  }: typeof import("../../docs/components/hero/city/scene.ts") = await import(
    picture.sceneUrl
  )
  const { copy, height, isSocial, mode, pixels, seconds, width } = picture
  const canvas = document.createElement("canvas")
  const city = await createCity({
    canvas,
    hasPage: !isSocial,
    isComplete: isSocial,
    mode,
    /* Keeps the camera and the deck still while the traffic runs. */
    reducedMotion: isSocial,
    wake: () => undefined,
  })
  const pointer = {
    down: false,
    drag: 0,
    hold: true,
    idle: Number.POSITIVE_INFINITY,
    inside: false,
    touch: false,
    x: 0,
    y: 0,
  }
  /* A page is drawn as large as the scene draws it there. The card has no page,
   * so it is drawn at twice its size. */
  const zoom = isSocial ? 2 : 1
  const step = 1 / 20

  city.resize({
    copy: {
      bottom: copy.bottom * zoom,
      right: copy.right * zoom,
      top: copy.top * zoom,
    },
    height: height * zoom,
    ratio: isSocial ? 1 : 2,
    width: width * zoom,
  })

  for (let time = 0; time < seconds; time += step) {
    city.frame(time, step, pointer, false)
  }

  city.frame(seconds, 0, pointer, "now")

  const output = document.createElement("canvas")
  const pen = output.getContext("2d")

  if (!pen) {
    throw new Error("The page has no 2D canvas")
  }

  output.width = pixels
  output.height = Math.round((pixels * height) / width)
  pen.imageSmoothingQuality = "high"
  pen.drawImage(canvas, 0, 0, output.width, output.height)
  city.dispose()

  return output.toDataURL("image/webp", picture.quality)
}

async function writePicture(chromeBrowser: Browser, picture: Picture) {
  const { file, height, width } = picture
  /* The scene loads smaller textures in a small window. */
  const page = await chromeBrowser.newPage({ viewport: { height, width } })

  try {
    await serveDocs(page)
    await page.goto(origin)

    const dataUrl = await page.evaluate(drawPicture, {
      ...picture,
      sceneUrl,
    })
    const output = path.join(docsPublic, file)

    await mkdir(path.dirname(output), { recursive: true })
    await writeFile(output, Buffer.from(dataUrl.split(",")[1] ?? "", "base64"))
  } finally {
    await page.close()
  }
}

const pictures = [...stills, social]
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})

try {
  for (const picture of pictures) {
    // biome-ignore lint/performance/noAwaitInLoops: one scene already uses every core
    await writePicture(browser, picture)
  }
} finally {
  await browser.close()
}

console.log(
  `Wrote ${pictures.length} pictures of the city to ${path.join(docsPublic, "hero")}`
)
