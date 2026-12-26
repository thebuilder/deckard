import { readFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright"
import { irisStillPath } from "../../docs/lib/hero-iris.ts"

/*
 * The landing page's share card: the wordmark and the headline beside the hero's
 * iris. It reads the still compose-hero-iris.ts writes, so it runs after that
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
const [iris, wordmarkFont, textFont] = await Promise.all([
  dataUrl(path.join(docsPublic, irisStillPath), "image/webp"),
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
    color: #e2e8f0;
    background: #0f172a;
  }
  .brand { position: absolute; top: 64px; left: 72px; display: flex; gap: 16px; align-items: center; }
  .brand svg { width: 44px; height: 44px; --deckard-icon-surface: #0f172a; --deckard-icon-ink: #e2e8f0; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 30px; font-weight: 500; letter-spacing: 0.04em; }
  h1 {
    position: absolute; left: 72px; bottom: 156px; width: 500px;
    font-size: 72px; font-weight: 650; line-height: 1.02; letter-spacing: -0.03em;
  }
  p { position: absolute; left: 72px; bottom: 64px; width: 440px; font-size: 25px; line-height: 1.35; color: #a9b7cc; }
  .iris { position: absolute; left: 535px; top: -115px; width: 860px; height: 860px; }
</style>
</head>
<body>
  <img alt="" class="iris" src="${iris}">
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
