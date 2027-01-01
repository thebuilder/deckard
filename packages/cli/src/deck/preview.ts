import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import { availableParallelism } from "node:os"
import path from "node:path"
import process from "node:process"

import type { Browser, BrowserContext, Page } from "playwright"
import type { ColorMode } from "../output.ts"
import { write } from "../output.ts"
import { deckPackageManager, execCommand } from "../package-manager.ts"
import { projectRoot, resolveFromProject } from "../project.ts"
import { assertColorMode, colorModeStorageKey } from "./color-mode.ts"
import { loadDeck } from "./deck-module.ts"
import { loadPlaywright } from "./tooling.ts"

// Resolved rather than assumed: in this workspace these are packages/core and
// packages/themes, and in a published deck they are whatever node_modules the
// app installed. A deck that cannot resolve core fails at the build below, with
// a better message than here, and a deck with no installed theme package
// resolves to nothing and contributes no inputs.
const corePackage = resolveFromProject("@thebuilder/deckard-core/package.json")
const themesPackage = resolveFromProject(
  "@thebuilder/deckard-themes/package.json"
)

// The stylesheets are the reason the theme package is here: a retuned token
// changes every slide and nothing under app/ or deck/ moves with it.
function packageInputs(packagePath: string | null) {
  if (!packagePath) {
    return []
  }

  const directory = path.dirname(packagePath)

  return [
    packagePath,
    path.join(directory, "src"),
    path.join(directory, "dist"),
  ]
}

interface BuildProfile {
  env: Record<string, string>
  id: string
}

interface CanvasGeometry {
  height: number
  margin: number
  width: number
}

/** A slide and the path the deck serves it at, which `routes.slides` can move. */
export interface SlideRoute {
  href: string
  id: string
  /** Its place in the deck, counted from 1, however few slides were asked for. */
  number: number
}

export interface CanvasSession {
  canvas: CanvasGeometry
  /**
   * Opens each slide in one color mode, a few pages at a time, and hands it to
   * `run`. The results come back in the order of `slides`.
   */
  eachSlide: <Result>(
    slides: readonly SlideRoute[],
    colorMode: ColorMode,
    run: (page: Page, slide: SlideRoute) => Promise<Result>
  ) => Promise<Result[]>
  slides: SlideRoute[]
  /** The color modes the deck's theme carries. */
  themeModes: readonly ColorMode[]
}

interface SessionOptions {
  /** The slides to open, by id. Every slide when it is left out. */
  only?: string[]
  port: number
  profile: BuildProfile
  skipBuild: boolean
}

// The deck as the audience sees it: chrome visible, color mode left to the browser so one build serves both.
export const previewProfile: BuildProfile = { env: {}, id: "preview" }

// The PDF build bakes the color mode into the HTML class and hides the chrome, so it needs a build of its own.
export function pdfProfile(colorMode: ColorMode): BuildProfile {
  return {
    env: { NEXT_PUBLIC_PDF_EXPORT: "1", NEXT_PUBLIC_PDF_THEME: colorMode },
    id: `pdf-${colorMode}`,
  }
}

const buildStampPath = path.join(projectRoot, ".next", "deckard-build.json")

// Run the deck's Next entry point through Node so Windows needs no shell shim.
function nextEntryPoint(): string {
  const entry = resolveFromProject("next/dist/bin/next")

  if (!entry) {
    throw new Error(
      "Next.js does not resolve from this deck. Install the deck dependencies, then run this again."
    )
  }

  return entry
}

const buildInputs = [
  path.join(projectRoot, "app"),
  path.join(projectRoot, "assets"),
  path.join(projectRoot, "components"),
  path.join(projectRoot, "deck"),
  path.join(projectRoot, "hooks"),
  path.join(projectRoot, "lib"),
  path.join(projectRoot, "public"),
  path.join(projectRoot, "components.json"),
  path.join(projectRoot, "next.config.mjs"),
  path.join(projectRoot, "next.config.ts"),
  path.join(projectRoot, "package.json"),
  path.join(projectRoot, "postcss.config.mjs"),
  path.join(projectRoot, "postcss.config.ts"),
  path.join(projectRoot, "tsconfig.json"),
  ...packageInputs(corePackage),
  ...packageInputs(themesPackage),
]

function newestModification(target: string): number {
  const stats = fs.statSync(target, { throwIfNoEntry: false })

  if (!stats) {
    return 0
  }

  if (!stats.isDirectory()) {
    return stats.mtimeMs
  }

  return fs
    .readdirSync(target)
    .reduce(
      (newest, entry) =>
        Math.max(newest, newestModification(path.join(target, entry))),
      stats.mtimeMs
    )
}

function isBuildFresh(profile: BuildProfile): boolean {
  const stamp = fs.readFileSync(buildStampPath, "utf8").toString()
  const parsed = JSON.parse(stamp) as { builtAtMs?: number; id?: string }

  if (parsed.id !== profile.id || typeof parsed.builtAtMs !== "number") {
    return false
  }

  const newestInput = buildInputs.reduce(
    (newest, input) => Math.max(newest, newestModification(input)),
    0
  )

  return parsed.builtAtMs >= newestInput
}

function hasFreshBuild(profile: BuildProfile): boolean {
  try {
    return isBuildFresh(profile)
  } catch {
    return false
  }
}

function ensureBuild(profile: BuildProfile, skipBuild: boolean): void {
  if (skipBuild) {
    write("Reusing the existing build (--skip-build).")
    return
  }

  if (hasFreshBuild(profile)) {
    write(`Reusing the fresh ${profile.id} build.`)
    return
  }

  const result = spawnSync(process.execPath, [nextEntryPoint(), "build"], {
    cwd: projectRoot,
    env: { ...process.env, ...profile.env },
    stdio: "inherit",
  })

  if (result.status !== 0) {
    throw new Error("next build failed. Fix the build, then run this again.")
  }

  fs.writeFileSync(
    buildStampPath,
    `${JSON.stringify({ builtAtMs: Date.now(), id: profile.id }, null, 2)}\n`
  )
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

interface PreviewServer {
  hasExited: () => boolean
  stop: () => Promise<void>
}

function startNextServer(port: number, env: Record<string, string>) {
  const child = spawn(
    process.execPath,
    [nextEntryPoint(), "start", "-p", String(port)],
    {
      cwd: projectRoot,
      env: { ...process.env, ...env, NODE_ENV: "production" },
      stdio: "inherit",
    }
  )

  let hasExited = false
  const exited = new Promise<void>((resolve) => {
    child.on("exit", () => {
      hasExited = true
      resolve()
    })
  })

  const server: PreviewServer = {
    hasExited: () => hasExited,
    stop: async () => {
      if (!hasExited) {
        child.kill("SIGTERM")
      }

      await exited
    },
  }

  // Once: a second Ctrl+C has nothing left to do, and the parent has to leave
  // with the child rather than swallow the signal and outlive the server.
  process.once("SIGINT", () => {
    child.kill("SIGTERM")
    setTimeout(() => process.exit(130), 500)
  })

  return server
}

// Without this, a busy port hands the run to whatever else is answering there and the results describe the wrong app.
async function assertPortIsFree(baseUrl: string): Promise<void> {
  try {
    await fetch(baseUrl, { signal: AbortSignal.timeout(2000) })
  } catch {
    return
  }

  throw new Error(
    `Something is already serving ${baseUrl}. Stop it, or pass --port=<free port>.`
  )
}

async function isServing(baseUrl: string): Promise<boolean> {
  try {
    return (await fetch(baseUrl)).ok
  } catch {
    return false
  }
}

async function waitForServer(
  baseUrl: string,
  server: PreviewServer
): Promise<void> {
  const timeoutMs = 60_000
  const start = Date.now()

  while (Date.now() - start < timeoutMs) {
    if (server.hasExited()) {
      throw new Error(
        `The preview server exited before it was ready. Check the output above, and whether ${baseUrl} is already taken.`
      )
    }

    // biome-ignore lint/performance/noAwaitInLoops: polling the server has to be sequential
    if (await isServing(baseUrl)) {
      return
    }

    await sleep(500)
  }

  throw new Error(`Timed out waiting for the server at ${baseUrl}.`)
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

// Read from the canvas the route renders, so a deck that sets its own size is captured at it.
async function readCanvasGeometry(page: Page): Promise<CanvasGeometry> {
  const geometry = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLElement>("[data-slide-canvas]")
    const viewport = document.querySelector<HTMLElement>(
      "[data-slide-viewport]"
    )

    return {
      height: Number(canvas?.dataset.canvasHeight),
      margin: Number(viewport?.dataset.canvasMargin),
      width: Number(canvas?.dataset.canvasWidth),
    }
  })

  const isUsable =
    [geometry.width, geometry.height].every(isPositive) && geometry.margin >= 0

  if (!isUsable) {
    throw new Error(
      "Could not read the deck canvas size from the slide route. Check that SlideShell still renders SlideViewport and SlideCanvas."
    )
  }

  return geometry
}

async function probeCanvas(
  browser: Browser,
  url: URL
): Promise<CanvasGeometry> {
  const page = await browser.newPage({
    viewport: { height: 1080, width: 1920 },
  })

  try {
    await page.goto(url.href, { waitUntil: "load" })

    return await readCanvasGeometry(page)
  } finally {
    await page.close()
  }
}

export async function launchBrowser(): Promise<Browser> {
  const { chromium } = await loadPlaywright()

  try {
    return await chromium.launch({ headless: true })
  } catch (error) {
    throw new Error(
      `Failed to launch Chromium. Run: ${execCommand(deckPackageManager(projectRoot), ["playwright", "install", "chromium"])}`,
      { cause: error }
    )
  }
}

// The route clamps the step to the slide's own count, so this opens any slide
// with every step revealed. A PDF of the first step would lose the rest.
const lastStep = 999

export async function openSlide(
  page: Page,
  baseUrl: string,
  href: string,
  colorMode: ColorMode
): Promise<void> {
  const url = new URL(href, baseUrl)

  url.searchParams.set("step", String(lastStep))

  const response = await page.goto(url.href, { waitUntil: "networkidle" })

  // The slides come from deck/deck.ts and the pages from the build, so an old
  // build can be missing one. Its 404 page would pass for the slide.
  if (response && !response.ok()) {
    throw new Error(
      `${href} answered ${response.status()}. The build does not have this slide. Run again without --skip-build, and check that the deck has the same slides in a production build.`
    )
  }

  // A theme can self-host its typeface, and its text is missing or in a fallback
  // until the file arrives. Every capture below measures or photographs the slide, so
  // both have to wait for the real face to land or they record the wrong metrics.
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(80)

  assertColorMode(
    await page.evaluate(() => [...document.documentElement.classList]),
    colorMode,
    href
  )
}

// Every capture below is a still of the deck, so the page is told it is being
// photographed before the deck loads. The runtime reads this off the document
// element and holds anything that moves on its one deterministic frame, which is
// what makes two runs of the same slide the same image. The name is what
// @thebuilder/deckard-core exports as `captureAttribute`, written out here the way the
// canvas and viewport selectors above are: the CLI reads the deck's DOM rather
// than importing the deck's runtime.
async function markAsCapture(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const mark = () => {
      document.documentElement?.setAttribute("data-deck-capture", "")
    }

    // The document element does not exist yet on the first call in some
    // navigations, so the mark is retried as the document opens.
    mark()
    document.addEventListener("readystatechange", mark)
  })
}

// The context color scheme only answers a theme that asks the operating system.
// The stored choice is what a theme with a default of its own reads first.
async function seedColorMode(
  context: BrowserContext,
  colorMode: ColorMode
): Promise<void> {
  await context.addInitScript(
    ({ key, mode }) => {
      window.localStorage.setItem(key, mode)
    },
    { key: colorModeStorageKey, mode: colorMode }
  )
}

// Each page is a full deck render, so more of them than this slows every one down.
const maxPages = 4

// Results land by index, so the order is the deck's and not the order the pages
// finished in.
async function runLanes<Item, Result>(
  items: readonly Item[],
  lanes: number,
  run: (item: Item, lane: number) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = []
  const queue = [...items.entries()]

  async function work(lane: number) {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, item] = next

      // biome-ignore lint/performance/noAwaitInLoops: one lane is one page, which holds one slide at a time
      results[index] = await run(item, lane)
    }
  }

  await Promise.all(Array.from({ length: lanes }, (_, lane) => work(lane)))

  return results
}

async function openContext(
  browser: Browser,
  colorMode: ColorMode,
  viewport: { height: number; width: number }
): Promise<BrowserContext> {
  const context = await browser.newContext({ colorScheme: colorMode, viewport })

  await seedColorMode(context, colorMode)
  await markAsCapture(context)

  return context
}

/** The slides `only` names, in deck order. A name the deck does not have is an error. */
export function selectSlides(
  slides: readonly SlideRoute[],
  only?: readonly string[]
): SlideRoute[] {
  if (!only) {
    return [...slides]
  }

  const missing = only.filter((id) => !slides.some((slide) => slide.id === id))

  if (missing.length > 0) {
    throw new Error(
      `No slide ${missing.map((id) => `"${id}"`).join(" or ")} in this deck. It has: ${slides.map((slide) => slide.id).join(", ")}.`
    )
  }

  return slides.filter((slide) => only.includes(slide.id))
}

// Read before the build, so a misspelled slide fails in a second.
async function readSlides(only?: readonly string[]) {
  const { slides, theme } = await loadDeck()

  if (slides.length === 0) {
    throw new Error("The deck has no slides. Add one to deck/slides.tsx.")
  }

  const routes = slides.map(({ href, id }, index) => ({
    href,
    id,
    number: index + 1,
  }))

  return { slides: selectSlides(routes, only), themeModes: theme.colorModes }
}

// Build, serve, and open pages sized so the canvas renders at scale 1, which is what every capture below needs.
export async function withCanvasSession<T>(
  options: SessionOptions,
  run: (session: CanvasSession) => Promise<T>
): Promise<T> {
  const { slides, themeModes } = await readSlides(options.only)

  ensureBuild(options.profile, options.skipBuild)

  const baseUrl = `http://127.0.0.1:${options.port}`

  await assertPortIsFree(baseUrl)

  const server = startNextServer(options.port, options.profile.env)

  try {
    await waitForServer(baseUrl, server)

    const browser = await launchBrowser()

    try {
      const canvas = await probeCanvas(
        browser,
        new URL(slides[0].href, baseUrl)
      )
      const gutter = canvas.margin * 2
      const viewport = {
        height: canvas.height + gutter,
        width: canvas.width + gutter,
      }

      const eachSlide: CanvasSession["eachSlide"] = async (
        chosen,
        colorMode,
        runSlide
      ) => {
        const context = await openContext(browser, colorMode, viewport)
        const lanes = Math.min(maxPages, availableParallelism(), chosen.length)

        try {
          const pages = await Promise.all(
            Array.from({ length: lanes }, () => context.newPage())
          )

          return await runLanes(chosen, lanes, async (slide, lane) => {
            await openSlide(pages[lane], baseUrl, slide.href, colorMode)

            return await runSlide(pages[lane], slide)
          })
        } finally {
          await context.close()
        }
      }

      return await run({ canvas, eachSlide, slides, themeModes })
    } finally {
      await browser.close()
    }
  } finally {
    await server.stop()
  }
}
