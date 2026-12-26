import type { ParsedArgs } from "../args.ts"
import { booleanFlag, listFlag, numberFlag } from "../args.ts"
import { requestedColorModes } from "../deck/color-mode.ts"
import type { OverflowFinding } from "../deck/overflow.ts"
import { loadLayout, measureSlide, overflowLines } from "../deck/overflow.ts"
import type { CanvasSession } from "../deck/preview.ts"
import { previewProfile, withCanvasSession } from "../deck/preview.ts"
import { write } from "../output.ts"

export function runCheckOverflow(args: ParsedArgs): Promise<void> {
  const only = listFlag(args, "slide")
  const port = numberFlag(args, "port", 3412)
  const skipBuild = booleanFlag(args, "skip-build")

  async function checkSlides(session: CanvasSession) {
    const { canvas, eachSlide, slides, themeModes } = session
    const layout = await loadLayout()
    const modes = requestedColorModes(args, themeModes)
    const found: OverflowFinding[] = []

    for (const mode of modes) {
      // biome-ignore lint/performance/noAwaitInLoops: each mode already fills every page the harness opens
      const findings = await eachSlide(slides, mode, (page, slide) =>
        measureSlide(page, slide, mode, layout)
      )

      found.push(...findings.flat())
    }

    if (found.length === 0) {
      write(
        `${slides.length} ${slides.length === 1 ? "slide fits" : "slides fit"} the ${canvas.width}x${canvas.height} canvas in ${modes.join(" and ")} mode, clear of the chrome and clipping nothing.`
      )
      return
    }

    const clipped = new Set(found.map((finding) => finding.href))

    throw new Error(
      [
        ...overflowLines(found, modes),
        `${clipped.size} of ${slides.length} slides lose content to the canvas edge, the chrome, or a box that hides it. Trim the content, or wrap the part that has to scroll in SlideScrollArea.`,
      ].join("\n")
    )
  }

  return withCanvasSession(
    { only, port, profile: previewProfile, skipBuild },
    checkSlides
  )
}
