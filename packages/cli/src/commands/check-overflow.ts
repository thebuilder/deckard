import { pathToFileURL } from "node:url"

import type { SlideLayoutFinding } from "@thebuilder/deckard-core/layout"
import type { Page } from "playwright"
import type { ParsedArgs } from "../args.ts"
import { booleanFlag, numberFlag } from "../args.ts"
import type { CanvasSession, SlideRoute } from "../deck/preview.ts"
import {
  openSlide,
  previewProfile,
  withCanvasSession,
} from "../deck/preview.ts"
import type { ColorMode } from "../output.ts"
import { write } from "../output.ts"
import { resolveFromProject } from "../project.ts"

interface SlideFinding extends SlideLayoutFinding {
  href: string
}

type LayoutModule = typeof import("@thebuilder/deckard-core/layout")

// The deck's own copy of the measurement, which is also what SlideOverflowGuard
// draws its amber ring from in next dev.
async function loadLayout(): Promise<LayoutModule> {
  const resolved = resolveFromProject("@thebuilder/deckard-core/layout")

  if (!resolved) {
    throw new Error(
      "This deck's @thebuilder/deckard-core does not export the layout measurement this check runs. Update @thebuilder/deckard-core, then run deckard doctor if it still does not resolve."
    )
  }

  return (await import(pathToFileURL(resolved).href)) as LayoutModule
}

async function checkSlide(
  page: Page,
  baseUrl: string,
  { href, id }: SlideRoute,
  colorMode: ColorMode,
  layout: LayoutModule
): Promise<SlideFinding[]> {
  await openSlide(page, baseUrl, href, colorMode)

  // No canvas handed in: the route serves one slide, so the measurement finds
  // the canvas itself, exactly as the guard does when it runs in the page.
  const report = await page.evaluate(layout.measureSlideLayout, null)

  if (!report.framed) {
    throw new Error(
      `Slide ${id} rendered no [data-slide-frame] element. Check that the route still renders SlideShell.`
    )
  }

  return report.findings.map((finding) => ({ ...finding, href }))
}

export function runCheckOverflow(args: ParsedArgs): Promise<void> {
  const colorMode: ColorMode = booleanFlag(args, "light") ? "light" : "dark"
  const port = numberFlag(args, "port", 3412)
  const skipBuild = booleanFlag(args, "skip-build")

  async function checkSlides({ baseUrl, canvas, page, slides }: CanvasSession) {
    const layout = await loadLayout()
    const found: SlideFinding[] = []

    for (const slide of slides) {
      // biome-ignore lint/performance/noAwaitInLoops: slides are measured one at a time on a single page
      found.push(...(await checkSlide(page, baseUrl, slide, colorMode, layout)))
    }

    if (found.length === 0) {
      write(
        `${slides.length} slides fit the ${canvas.width}x${canvas.height} canvas in ${colorMode} mode, clear of the chrome and clipping nothing.`
      )
      return
    }

    const clipped = new Set(found.map((finding) => finding.href))

    throw new Error(
      [
        ...found.map(
          (finding) =>
            `${finding.href}  ${layout.describeSlideLayoutFinding(finding)}`
        ),
        `${clipped.size} of ${slides.length} slides lose content to the canvas edge, the chrome, or a box that hides it. Trim the content, or wrap the part that has to scroll in SlideScrollArea.`,
      ].join("\n")
    )
  }

  return withCanvasSession(
    { colorMode, port, profile: previewProfile, skipBuild },
    checkSlides
  )
}
