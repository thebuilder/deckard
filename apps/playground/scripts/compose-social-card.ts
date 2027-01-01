import { readFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright"
import { citySocialPath } from "../../docs/lib/hero-city.ts"

/*
 * The landing page's share card: the wordmark and the headline over the hero's
 * city. It reads the picture compose-hero-city.ts writes, so it runs after that
 * script.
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

const mark = await readFile(path.join(docsPublic, "icon.svg"), "utf8")
const [city, wordmarkFont, textFont] = await Promise.all([
  dataUrl(path.join(docsPublic, citySocialPath), "image/webp"),
  dataUrl(path.join(docsPublic, "fonts/deckard-wordmark.woff2"), "font/woff2"),
  dataUrl(path.join(themeFonts, "schibsted-grotesk-latin.woff2"), "font/woff2"),
])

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
  .city { position: absolute; inset: 0; width: 100%; height: 100%; }
  .brand { position: absolute; top: 56px; left: 64px; display: flex; gap: 16px; align-items: center; }
  .brand svg { width: 44px; height: 44px; --deckard-icon-surface: #080d10; --deckard-icon-ink: #f5f9fa; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 30px; font-weight: 500; letter-spacing: 0.04em; }
  .copy { position: absolute; left: 64px; bottom: 58px; width: 496px; }
  h1 { font-size: 72px; font-weight: 650; line-height: 1; letter-spacing: -0.03em; }
  p { margin-top: 24px; font-size: 25px; line-height: 1.35; color: #d3dce0; }
</style>
</head>
<body>
  <img alt="" class="city" src="${city}">
  <div class="brand">${mark}<span>Deckard</span></div>
  <div class="copy">
    <h1>Slides are React components</h1>
    <p>A Next.js framework for presentations</p>
  </div>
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
