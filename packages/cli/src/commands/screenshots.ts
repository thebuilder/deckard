import path from "node:path"

import type { ParsedArgs } from "../args.ts"
import { booleanFlag, listFlag, numberFlag, stringFlag } from "../args.ts"
import { requestedColorModes } from "../deck/color-mode.ts"
import type { CanvasSession } from "../deck/preview.ts"
import { previewProfile, withCanvasSession } from "../deck/preview.ts"
import {
  assertScreenshotDirectory,
  resetScreenshotDirectory,
  resolveScreenshotDirectory,
  writeManifest,
} from "../deck/screenshot-store.ts"
import { write } from "../output.ts"
import { composeContactSheet, defaultColumns } from "./contact-sheet.ts"

// The route title is the slide title, run through the metadata template.
function slideTitle(documentTitle: string) {
  return documentTitle.split(" · ")[0]?.trim() || documentTitle
}

export async function runScreenshots(args: ParsedArgs): Promise<void> {
  const [colorMode, ...otherModes] = requestedColorModes(args, ["dark"])
  const only = listFlag(args, "slide")
  const port = numberFlag(args, "port", 3411)
  const skipBuild = booleanFlag(args, "skip-build")
  const max = numberFlag(args, "max", Number.POSITIVE_INFINITY)
  const columns = numberFlag(args, "columns", defaultColumns)
  const directory = resolveScreenshotDirectory(stringFlag(args, "out"))

  if (otherModes.length > 0) {
    throw new Error(
      "One set of screenshots holds one color mode. Run this once with --light and once with --dark, each with its own --out."
    )
  }

  assertScreenshotDirectory(directory)

  async function captureSlides({ canvas, eachSlide, slides }: CanvasSession) {
    resetScreenshotDirectory(directory)

    const captured = await eachSlide(
      slides.slice(0, max),
      colorMode,
      async (page, { href, id, number }) => {
        const file = `${id}.png`

        await page.locator("[data-slide-canvas]").screenshot({
          animations: "disabled",
          path: path.join(directory, file),
          type: "png",
        })

        write(`Captured ${file}`)

        return { file, href, id, number, title: slideTitle(await page.title()) }
      }
    )

    writeManifest(directory, {
      canvas: { height: canvas.height, width: canvas.width },
      colorMode,
      slides: captured,
    })

    write(
      `${captured.length} ${captured.length === 1 ? "slide" : "slides"} at ${canvas.width}x${canvas.height} in ${directory}`
    )
  }

  await withCanvasSession(
    { only, port, profile: previewProfile, skipBuild },
    captureSlides
  )

  if (booleanFlag(args, "sheet")) {
    await composeContactSheet(directory, columns)
  }
}
