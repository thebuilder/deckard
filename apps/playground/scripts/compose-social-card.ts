import { readFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright"
import { themePreviewPath } from "../../docs/lib/slide-previews.ts"

/*
 * The landing page's share card: the wordmark and the headline beside one slide
 * in several themes, stacked the way the mark is. It reads the captures
 * capture-doc-previews.ts writes, so it runs after that script.
 */

const docsPublic = path.resolve(import.meta.dirname, "../../docs/public")
const themeFonts = path.resolve(
  import.meta.dirname,
  "../../../packages/themes/src/fonts"
)
const outputPath = path.join(docsPublic, "social/home.png")

const card = { height: 630, width: 1200 }

async function dataUrl(file: string, type: string) {
  return `data:${type};base64,${(await readFile(file)).toString("base64")}`
}

// Back to front.
const stack = [
  { mode: "dark", theme: "blueprint" },
  { mode: "dark", theme: "phosphor" },
  { mode: "light", theme: "atelier" },
  { mode: "light", theme: "cotton" },
] as const

const front = { left: 545, top: 240 }
const step = { left: 85, top: -104 }

const mark = await readFile(path.join(docsPublic, "og-mark.svg"), "utf8")
const [wordmarkFont, textFont] = await Promise.all([
  dataUrl(path.join(docsPublic, "fonts/deckard-wordmark.woff2"), "font/woff2"),
  dataUrl(path.join(themeFonts, "schibsted-grotesk-latin.woff2"), "font/woff2"),
])

const slides = await Promise.all(
  stack.map(async ({ mode, theme }, index) => {
    const depth = stack.length - 1 - index
    const src = await dataUrl(
      path.join(docsPublic, themePreviewPath(theme, "opening", mode)),
      "image/jpeg"
    )

    return `<img alt="" src="${src}" style="left: ${front.left + depth * step.left}px; top: ${front.top + depth * step.top}px">`
  })
)

const html = `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: Wordmark; src: url(${wordmarkFont}); font-weight: 400 900; }
  @font-face { font-family: Text; src: url(${textFont}); font-weight: 400 900; }
  * { box-sizing: border-box; margin: 0; }
  body {
    position: relative;
    width: ${card.width}px;
    height: ${card.height}px;
    overflow: hidden;
    font-family: Text, sans-serif;
    color: #f5f9fa;
    background: #080d10;
  }
  .brand { position: absolute; top: 56px; left: 64px; display: flex; gap: 16px; align-items: center; }
  .brand svg { width: 44px; height: 44px; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 30px; font-weight: 500; letter-spacing: 0.04em; }
  h1 {
    position: absolute; left: 64px; bottom: 116px; width: 440px;
    font-size: 68px; font-weight: 650; line-height: 1.02; letter-spacing: -0.03em;
  }
  p { position: absolute; left: 64px; bottom: 58px; font-size: 24px; line-height: 1.35; color: #c6d1d6; }
  img {
    position: absolute; width: 640px; height: 360px; border-radius: 14px;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 12%), -18px 24px 60px rgb(0 0 0 / 80%);
  }
</style>
</head>
<body>
  ${slides.join("")}
  <div class="brand">${mark}<span>Deckard</span></div>
  <h1>Slides are React components</h1>
  <p>A Next.js framework for presentations</p>
</body>
</html>`

const browser = await chromium.launch()

try {
  const page = await browser.newPage({ viewport: card })

  await page.setContent(html, { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: outputPath, type: "png" })
} finally {
  await browser.close()
}

console.log(`Wrote the share card to ${outputPath}`)
