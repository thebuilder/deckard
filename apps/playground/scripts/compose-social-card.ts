import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Browser } from "playwright"
import { chromium } from "playwright"
import sharp from "sharp"
import { canvasConfig } from "../deck/canvas-config.ts"

/*
 * The landing page's share card: a slide's source beside the slide it renders,
 * with the same slide in other themes behind it. The playground renders the
 * slides, so it has to be running.
 */

const origin = process.argv[2] ?? "http://localhost:3000"
const docsPublic = path.resolve(import.meta.dirname, "../../docs/public")
const themeFonts = path.resolve(
  import.meta.dirname,
  "../../../packages/themes/src/fonts"
)
const outputPath = path.join(docsPublic, "social/home.png")

const card = { height: 630, width: 1200 }

/* Drawn larger and scaled down, which keeps the edges of the slides smooth. */
const drawScale = 2

const title = "Slides are React components"

/* From the back to the front. */
const themes = ["cotton", "blueprint", "atelier"]

async function dataUrl(file: string, type: string) {
  return `data:${type};base64,${(await readFile(file)).toString("base64")}`
}

/* The example deck's opener with nothing but this title. */
async function drawSlide(chromeBrowser: Browser, theme: string) {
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
    const heading = slide?.querySelector("[data-slide-title]")

    if (!(slide && heading)) {
      throw new Error("The opener has no title to replace.")
    }

    heading.textContent = text

    for (const part of slide.querySelectorAll(
      "[data-slide-lead], [data-slide-hero-meta]"
    )) {
      part.remove()
    }
  }, title)
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  })
  await page.evaluate(() => document.fonts.ready)

  const picture = await page.locator("[data-slide-canvas]").screenshot()

  await context.close()

  return `data:image/png;base64,${picture.toString("base64")}`
}

const mark = await readFile(path.join(docsPublic, "icon.svg"), "utf8")
const [wordmarkFont, textFont, codeFont] = await Promise.all([
  dataUrl(path.join(docsPublic, "fonts/deckard-wordmark.woff2"), "font/woff2"),
  dataUrl(path.join(themeFonts, "schibsted-grotesk-latin.woff2"), "font/woff2"),
  dataUrl(path.join(themeFonts, "ibm-plex-mono-500-latin.woff2"), "font/woff2"),
])

const browser = await chromium.launch()

try {
  const slides = await Promise.all(
    themes.map((theme) => drawSlide(browser, theme))
  )
  const html = `<!doctype html>
<html>
<head>
<style>
  @font-face { font-family: Wordmark; src: url(${wordmarkFont}); font-weight: 400 900; }
  @font-face { font-family: Text; src: url(${textFont}); font-weight: 400 900; }
  @font-face { font-family: Code; src: url(${codeFont}); font-weight: 500; }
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
  .brand { position: absolute; top: 46px; left: 52px; display: flex; gap: 15px; align-items: center; }
  .brand svg { width: 46px; height: 46px; --deckard-icon-surface: #080d10; --deckard-icon-ink: #f5f9fa; }
  .brand span { font-family: Wordmark, sans-serif; font-size: 33px; font-weight: 500; letter-spacing: 0.04em; }
  pre { position: absolute; top: 212px; left: 52px; font: 500 31px/1.48 Code, monospace; color: #dfe8ec; }
  pre b { font-weight: 500; color: #5fd6ea; }
  pre i { font-style: normal; color: #7ee0a0; }
  pre u { text-decoration: none; color: #ffb27a; }
  p { position: absolute; bottom: 44px; left: 52px; font-size: 29px; line-height: 1.28; }
  img {
    position: absolute;
    right: 48px;
    border-radius: 9px;
    box-shadow: 0 0 0 1.5px rgb(255 255 255 / 0.2), 0 -14px 44px rgb(0 0 0 / 0.5);
  }
  img:nth-of-type(1) { top: 36px; width: 640px; }
  img:nth-of-type(2) { top: 134px; width: 682px; }
  img:nth-of-type(3) { top: 232px; width: 724px; }
</style>
</head>
<body>
  ${slides.map((slide) => `<img alt="" src="${slide}">`).join("")}
  <div class="brand">${mark}<span>Deckard</span></div>
  <pre><b>&lt;HeroSlide</b>
  <i>title</i>=<u>"Slides
  are React
  components"</u>
<b>/&gt;</b></pre>
  <p>A Next.js framework<br>for presentations</p>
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
