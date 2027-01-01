import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright"

/*
 * The icons for browsers that do not take the SVG one: iOS reads only a PNG
 * apple-touch-icon, and some clients ask for /favicon.ico. Both put the mark
 * on a dark tile, in the colors og-mark.svg gives it. Run it after a change to that file.
 */

const playgroundApp = path.resolve(import.meta.dirname, "../app")
const docsPublic = path.resolve(import.meta.dirname, "../../docs/public")

const mark = await readFile(path.join(docsPublic, "og-mark.svg"), "utf8")

const browser = await chromium.launch()

async function tile(size: number, markSize: number, radius: number) {
  const page = await browser.newPage({
    viewport: { height: size, width: size },
  })

  await page.setContent(`<!doctype html>
<style>
  body { margin: 0; background: transparent; }
  div { display: grid; place-items: center; width: ${size}px; height: ${size}px; background: #080d10; border-radius: ${radius}px; }
  svg { width: ${markSize}px; height: ${markSize}px; }
</style>
<div>${mark}</div>`)

  const image = await page.screenshot({ omitBackground: true, type: "png" })

  await page.close()

  return image
}

/** An .ico file: a 6-byte header, a 16-byte entry for each image, then the PNGs. */
function ico(sizes: number[], images: Buffer[]) {
  const header = Buffer.alloc(6 + 16 * images.length)

  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let offset = header.length

  for (const [index, image] of images.entries()) {
    const entry = 6 + 16 * index

    header.writeUInt8(sizes[index], entry)
    header.writeUInt8(sizes[index], entry + 1)
    header.writeUInt16LE(1, entry + 4)
    header.writeUInt16LE(32, entry + 6)
    header.writeUInt32LE(image.length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)
    offset += image.length
  }

  return Buffer.concat([header, ...images])
}

try {
  // iOS rounds the corners itself, so this tile is square.
  const appleIcon = await tile(180, 112, 0)
  const sizes = [16, 32, 48]
  const favicon = ico(
    sizes,
    await Promise.all(
      sizes.map((size) =>
        tile(size, Math.round(size * 0.82), Math.round(size * 0.2))
      )
    )
  )

  await Promise.all([
    writeFile(path.join(docsPublic, "apple-touch-icon.png"), appleIcon),
    writeFile(path.join(docsPublic, "favicon.ico"), favicon),
    writeFile(path.join(playgroundApp, "apple-icon.png"), appleIcon),
    writeFile(path.join(playgroundApp, "favicon.ico"), favicon),
  ])
} finally {
  await browser.close()
}

console.log("Wrote the icons for the docs and the playground")
