import { readFile } from "node:fs/promises"
import { stripTypeScriptTypes } from "node:module"
import path from "node:path"
import type { Browser, Page } from "playwright"
import { chromium } from "playwright"
import {
  cityStillPath,
  cityStillShapes,
  cityStills,
} from "../../docs/lib/hero-city.ts"
import type { PreviewColorMode } from "../../docs/lib/slide-previews.ts"
import { writeAvif } from "./write-avif.ts"

/*
 * The pictures of the landing page's city, which the page shows where the scene does
 * not run. The page's own scene draws them. It shows the captures capture-doc-previews.ts writes, so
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

/* AVIF keeps the rain and the small windows at a fraction of the size of other
 * formats. */
const stillQuality = 58

interface Picture {
  /* The box around the text, as the scene takes it. */
  copy: { bottom: number; right: number; top: number }
  file: string
  height: number
  mode: PreviewColorMode
  width: number
}

const colorModes: PreviewColorMode[] = ["light", "dark"]

const stills = colorModes.flatMap((mode) =>
  cityStillShapes.map(
    (shape): Picture => ({
      ...cityStills[shape],
      file: cityStillPath(mode, shape),
      mode,
    })
  )
)

function contentTypeOf(file: string) {
  return file.endsWith(".avif") ? "image/avif" : "text/javascript"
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
  const { copy, height, mode, width } = picture
  const canvas = document.createElement("canvas")
  const city = await createCity({
    canvas,
    mode,
    wake: () => undefined,
  })

  await city.ready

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

  city.resize({
    copy,
    height,
    /* As large as the scene draws on a sharp screen. */
    ratio: 2,
    width,
  })

  city.frame(0, 0, pointer, "now")

  const dataUrl = canvas.toDataURL("image/png")

  city.dispose()

  return dataUrl
}

const packing: Promise<void>[] = []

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
    const drawn = Buffer.from(dataUrl.split(",")[1] ?? "", "base64")

    /* The next picture can be drawn while this one is packed. */
    packing.push(writeAvif(drawn, output, stillQuality))
  } finally {
    await page.close()
  }
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})

try {
  for (const picture of stills) {
    // biome-ignore lint/performance/noAwaitInLoops: one scene already uses every core
    await writePicture(browser, picture)
  }

  await Promise.all(packing)
} finally {
  await browser.close()
}

console.log(
  `Wrote ${stills.length} pictures of the city to ${path.join(docsPublic, "hero")}`
)
