import { pathToFileURL } from "node:url"

import type { SlideLayoutFinding } from "@thebuilder/deckard-core/layout"
import type { Page } from "playwright"
import type { ColorMode } from "../output.ts"
import { resolveFromProject } from "../project.ts"
import type { SlideRoute } from "./preview.ts"

type LayoutModule = typeof import("@thebuilder/deckard-core/layout")

export interface OverflowFinding {
  description: string
  href: string
  mode: ColorMode
}

// The deck's own copy of the measurement, which is also what SlideOverflowGuard
// draws its amber ring from in next dev.
export async function loadLayout(): Promise<LayoutModule> {
  const resolved = resolveFromProject("@thebuilder/deckard-core/layout")

  if (!resolved) {
    throw new Error(
      "This deck's @thebuilder/deckard-core does not export the layout measurement this check runs. Update @thebuilder/deckard-core, then run deckard doctor if it still does not resolve."
    )
  }

  return (await import(pathToFileURL(resolved).href)) as LayoutModule
}

/** What the slide open on `page` loses, one finding for each part. */
export async function measureSlide(
  page: Page,
  { href, id }: SlideRoute,
  mode: ColorMode,
  layout: LayoutModule
): Promise<OverflowFinding[]> {
  // No canvas handed in: the route serves one slide, so the measurement finds
  // the canvas itself, exactly as the guard does when it runs in the page.
  const report = await page.evaluate(layout.measureSlideLayout, null)

  if (!report.framed) {
    throw new Error(
      `Slide ${id} rendered no [data-slide-frame] element. Check that the route still renders SlideShell.`
    )
  }

  return report.findings.map((finding: SlideLayoutFinding) => ({
    description: layout.describeSlideLayoutFinding(finding),
    href,
    mode,
  }))
}

/** One line for each finding. One that shows up in several modes names them. */
export function overflowLines(
  findings: readonly OverflowFinding[],
  modes: readonly ColorMode[]
): string[] {
  const lines = new Map<string, ColorMode[]>()

  for (const { description, href, mode } of findings) {
    const line = `${href}  ${description}`

    lines.set(line, [...(lines.get(line) ?? []), mode])
  }

  return [...lines].map(([line, seen]) =>
    modes.length > 1 ? `${line}  (${seen.join(" and ")})` : line
  )
}
