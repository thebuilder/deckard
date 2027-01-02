import { readFile } from "node:fs/promises"
import { stripTypeScriptTypes } from "node:module"
import path from "node:path"
import type { Page } from "playwright"
import { chromium } from "playwright"
import type { CityView } from "../../docs/components/hero/city/viewer.ts"
import type { PreviewColorMode } from "../../docs/lib/slide-previews.ts"

/* Draws pictures of the landing page's city with the page's own scene. */

const docsRoot = path.resolve(import.meta.dirname, "../../docs")
const docsPublic = path.join(docsRoot, "public")
const threeBuild = path.join(docsRoot, "node_modules/three/build")

/* Nothing listens here. The browser asks, and this script answers. */
const origin = "http://localhost"
const sceneUrl = new URL("components/hero/city/scene.ts", origin).href
const emptyPage = `<!doctype html>
<script type="importmap">{"imports":{"three":"/three/three.module.js"}}</script>`

interface CityPicture {
  /* The box around the text, as the scene takes it. */
  copy: { bottom: number; right: number; top: number }
  /* Pictures that are in no folder, by the path the scene asks for. */
  files?: Record<string, Buffer>
  height: number
  mode: PreviewColorMode
  slides?: string[]
  view?: CityView
  width: number
}

function contentTypeOf(file: string) {
  if (file.endsWith(".avif")) {
    return "image/avif"
  }

  return file.endsWith(".png") ? "image/png" : "text/javascript"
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

async function serveDocs(page: Page, files: CityPicture["files"] = {}) {
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url())

    if (pathname === "/") {
      await route.fulfill({ body: emptyPage, contentType: "text/html" })

      return
    }

    try {
      await route.fulfill({
        body: files[pathname] ?? (await readServed(pathname)),
        contentType: contentTypeOf(pathname),
      })
    } catch {
      await route.fulfill({ body: `No file for ${pathname}`, status: 404 })
    }
  })
}

/* Runs in the browser, and returns the picture as a data URL. */
async function drawPicture(
  picture: Omit<CityPicture, "files"> & { sceneUrl: string }
) {
  const {
    createCity,
  }: typeof import("../../docs/components/hero/city/scene.ts") = await import(
    picture.sceneUrl
  )
  const { copy, height, mode, slides, view, width } = picture
  const canvas = document.createElement("canvas")
  const city = await createCity({
    canvas,
    mode,
    slides,
    view,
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

export async function launchCityBrowser() {
  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  })

  return {
    close: () => browser.close(),

    /* A PNG with two pixels for each CSS pixel. */
    async draw({ files, ...picture }: CityPicture): Promise<Buffer> {
      const { height, width } = picture
      /* The scene loads smaller textures in a small window. */
      const page = await browser.newPage({ viewport: { height, width } })

      try {
        await serveDocs(page, files)
        await page.goto(origin)

        const dataUrl = await page.evaluate(drawPicture, {
          ...picture,
          sceneUrl,
        })

        return Buffer.from(dataUrl.split(",")[1] ?? "", "base64")
      } finally {
        await page.close()
      }
    },
  }
}
