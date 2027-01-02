import path from "node:path"
import { chromium } from "playwright"
import sharp from "sharp"
import { citySlides } from "../../docs/lib/hero-city.ts"
import { canvasConfig } from "../deck/canvas-config.ts"
import { launchCityBrowser } from "./draw-city.ts"

/*
 * The landing page's share card: its headline on the big screen of the hero
 * city. The playground renders the slide, so it has to be running.
 */

const origin = process.argv[2] ?? "http://localhost:3000"
const outputPath = path.resolve(
  import.meta.dirname,
  "../../docs/public/social/home.jpg"
)

const card = { height: 630, width: 1200 }

/* The corner of the street across from the screen, close enough that the
 * headline reads in a small preview. */
const view = {
  lensX: 0.02,
  lensY: -0.06,
  tan: 0.3,
  tilt: 0,
  turn: -0.47,
  x: -4,
  y: 36,
  z: -50,
}

/* A wide hero, which is the kind the view above belongs to. */
const copy = { bottom: 590, right: 480, top: 300 }

const slidePath = "/share-slide.png"
const title = ["Put React", "on the big", "screen"]
const theme = "atelier"

/* The theme in orange, as customizeTheme would set it, and a headline that fills
 * the slide. */
const slideStyles = `
  nextjs-portal, [data-slide-lead], [data-slide-hero-meta] { display: none !important; }
  .atelier-theme.atelier-theme { --primary: #ff8a3d; --primary-foreground: #0b0c0f; }
  .atelier-theme.atelier-theme [data-slide-hero] [data-slide-title] {
    max-width: none;
    font-size: 318px;
    line-height: 0.9;
    white-space: pre;
  }
`

/* The example deck's opener with nothing but the headline. */
async function drawSlide() {
  const browser = await chromium.launch()

  try {
    const page = await browser.newPage({ viewport: canvasConfig })

    await page.addInitScript(() => {
      const mark = () => {
        document.documentElement?.setAttribute("data-deck-capture", "")
      }

      mark()
      document.addEventListener("readystatechange", mark)
    })

    const query = new URLSearchParams({
      footer: "off",
      header: "off",
      mode: "dark",
      theme,
    })

    await page.goto(`${origin}/example/opening?${query}`, {
      waitUntil: "networkidle",
    })
    await page.locator("[data-slide-title]").evaluate((heading, text) => {
      heading.textContent = text
    }, title.join("\n"))
    await page.addStyleTag({ content: slideStyles })
    await page.evaluate(() => document.fonts.ready)

    return await page.locator("[data-slide-canvas]").screenshot()
  } finally {
    await browser.close()
  }
}

const slide = await drawSlide()
const [, ...otherSlides] = citySlides("dark")
const browser = await launchCityBrowser()

try {
  const drawn = await browser.draw({
    ...card,
    copy,
    files: { [slidePath]: slide },
    mode: "dark",
    slides: [slidePath, ...otherSlides],
    view,
  })

  await sharp(drawn)
    .resize(card.width)
    .jpeg({ mozjpeg: true, quality: 82 })
    .toFile(outputPath)
} finally {
  await browser.close()
}

console.log(`Wrote the share card to ${outputPath}`)
