import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Browser } from "playwright"
import { chromium } from "playwright"
import sharp from "sharp"
import { canvasConfig } from "../deck/canvas-config.ts"
import { drawHall } from "./draw-hall.ts"

/*
 * The landing page's share card: its headline on a slide, seen from the back of
 * a full hall. The playground renders the slide, so it has to be running.
 */

const origin = process.argv[2] ?? "http://localhost:3000"
const docsPublic = path.resolve(import.meta.dirname, "../../docs/public")
const themeFonts = path.resolve(
  import.meta.dirname,
  "../../../packages/themes/src/fonts"
)
const outputPath = path.join(docsPublic, "social/home.png")

const card = { height: 630, width: 1200 }

/* Drawn larger and scaled down, which keeps the edges of the slide smooth. */
const drawScale = 2

const title = "Put React on the big screen"
const theme = "atelier"

/* The theme with the accent of the site, as customizeTheme would set it. */
const accentStyles =
  ".atelier-theme.atelier-theme { --primary: #22d3ee; --primary-foreground: #0b0c0f; }"

/* The hall covers the lower edge of the slide. */
const stage = 502

async function dataUrl(file: string, type: string) {
  return `data:${type};base64,${(await readFile(file)).toString("base64")}`
}

/* The example deck's opener with nothing but this title. */
async function drawSlide(chromeBrowser: Browser) {
  const context = await chromeBrowser.newContext({ viewport: canvasConfig })

  await context.addInitScript(() => {
    const mark = () => {
      document.documentElement?.setAttribute("data-deck-capture", "")
    }

    mark()
    document.addEventListener("readystatechange", mark)
  })

  const page = await context.newPage()
  const query = new URLSearchParams({
    footer: "off",
    header: "off",
    mode: "dark",
    theme,
  })

  await page.goto(`${origin}/example/opening?${query}`, {
    waitUntil: "networkidle",
  })
  await page.evaluate((text) => {
    const slide = document.querySelector("[data-slide-hero]")
    const heading = slide?.querySelector<HTMLElement>("[data-slide-title]")

    if (!(slide && heading)) {
      throw new Error("The opener has no title to replace.")
    }

    heading.textContent = text
    /* The edge of the disc falls between two letters. */
    heading.style.marginInlineStart = "42px"

    for (const part of slide.querySelectorAll(
      "[data-slide-lead], [data-slide-hero-meta]"
    )) {
      part.remove()
    }
  }, title)
  await page.addStyleTag({
    content: `nextjs-portal { display: none !important; } ${accentStyles}`,
  })
  await page.evaluate(() => document.fonts.ready)

  const picture = await page.locator("[data-slide-canvas]").screenshot()

  await context.close()

  return `data:image/png;base64,${picture.toString("base64")}`
}

const mark = await readFile(path.join(docsPublic, "icon.svg"), "utf8")
const [wordmarkFont, textFont] = await Promise.all([
  dataUrl(path.join(docsPublic, "fonts/deckard-wordmark.woff2"), "font/woff2"),
  dataUrl(path.join(themeFonts, "schibsted-grotesk-latin.woff2"), "font/woff2"),
])

const browser = await chromium.launch()

try {
  const slide = await drawSlide(browser)
  const html = `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: Wordmark; src: url(${wordmarkFont}); font-weight: 400 900; }
  @font-face { font-family: Text; src: url(${textFont}); font-weight: 400 900; }
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: ${card.width}px; height: ${card.height}px; overflow: hidden; }
  body > img { position: absolute; top: -22px; left: -10px; width: 1290px; }
  body > svg { position: absolute; inset: 0; }
  .brand { position: absolute; top: 336px; left: 88px; display: flex; gap: 16px; align-items: center; color: #f5f9fa; }
  .brand svg { width: 52px; height: 52px; --deckard-icon-surface: #0a0b0e; --deckard-icon-ink: #f5f9fa; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 39px; font-weight: 500; letter-spacing: 0.04em; }
  p { position: absolute; top: 402px; left: 88px; font: 500 34px/1.1 Text, sans-serif; color: #f5f9fa; }
</style>
</head>
<body>
  <img alt="" src="${slide}">
  ${drawHall({ ...card, stage })}
  <div class="brand">${mark}<span>Deckard</span></div>
  <p>React slides<br>for Next.js</p>
</body>
</html>`
  const page = await browser.newPage({
    deviceScaleFactor: drawScale,
    viewport: card,
  })

  await page.setContent(html, { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  await sharp(await page.screenshot())
    .resize(card.width)
    .png({ compressionLevel: 9 })
    .toFile(outputPath)
} finally {
  await browser.close()
}

console.log(`Wrote the share card to ${outputPath}`)
