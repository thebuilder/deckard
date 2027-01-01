import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Browser } from "playwright"
import { chromium } from "playwright"
import sharp from "sharp"
import { canvasConfig } from "../deck/canvas-config.ts"
import { drawStreet } from "./draw-street.ts"

/*
 * The landing page's share card: its headline on a slide, on a screen above a
 * street at night. The playground renders the slide, so it has to be running.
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

/* The theme in the orange of a city at night, as customizeTheme would set it. */
const accentStyles =
  ".atelier-theme.atelier-theme { --primary: #ff8a3d; --primary-foreground: #0b0c0f; }"

/* The ledge of the screen covers the lower edge of the slide. */
const screen = { height: 482, left: 98, top: 22, width: 1004 }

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
  const street = drawStreet({ ...card, screen })
  const html = `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: Wordmark; src: url(${wordmarkFont}); font-weight: 400 900; }
  @font-face { font-family: Text; src: url(${textFont}); font-weight: 400 900; }
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: ${card.width}px; height: ${card.height}px; overflow: hidden; }
  body > * { position: absolute; }
  body > svg { inset: 0; }
  .screen { top: ${screen.top}px; left: ${screen.left}px; width: ${screen.width}px; height: ${screen.height}px; overflow: hidden; box-shadow: 0 0 0 7px #07090c, 0 0 0 8.5px #6b3315; }
  .screen img { display: block; width: 100%; }
  .screen::after { position: absolute; inset: 0; content: ""; background: linear-gradient(#0000 65%, #2a0f0499); }
  .brand { top: 322px; left: 168px; display: flex; gap: 14px; align-items: center; color: #f5f9fa; }
  .brand svg { width: 48px; height: 48px; --deckard-icon-surface: #0a0b0e; --deckard-icon-ink: #f5f9fa; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 36px; font-weight: 500; letter-spacing: 0.04em; }
  p { top: 383px; left: 168px; font: 500 30px/1.12 Text, sans-serif; color: #f5f9fa; }
</style>
</head>
<body>
  ${street.behind}
  <div class="screen"><img alt="" src="${slide}"></div>
  ${street.front}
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
