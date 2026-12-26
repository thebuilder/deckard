import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import type { ParsedArgs } from "../args.ts"
import { booleanFlag, numberFlag } from "../args.ts"
import type { CanvasSession } from "../deck/preview.ts"
import { pdfProfile, withCanvasSession } from "../deck/preview.ts"
import { loadPdfLib } from "../deck/tooling.ts"
import type { ColorMode } from "../output.ts"
import { write } from "../output.ts"
import { projectRoot } from "../project.ts"

function pxToPt(px: number): number {
  return (px * 72) / 96
}

export function runExportPdf(args: ParsedArgs): Promise<void> {
  const outputPath = path.resolve(
    projectRoot,
    process.env.PDF_EXPORT_OUTPUT ?? "out/slides.pdf"
  )

  // A handout prints light unless you ask for the dark deck.
  const colorMode: ColorMode = booleanFlag(args, "dark") ? "dark" : "light"
  const port = numberFlag(
    args,
    "port",
    Number(process.env.PDF_EXPORT_PORT ?? 3410)
  )
  const skipBuild = booleanFlag(args, "skip-build")

  async function exportPdf({ canvas, eachSlide, slides }: CanvasSession) {
    const { PDFDocument } = await loadPdfLib()
    const pdf = await PDFDocument.create()

    const captures = await eachSlide(slides, colorMode, (page) =>
      page.locator("[data-slide-canvas]").screenshot({
        animations: "disabled",
        type: "png",
      })
    )

    for (const [index, { id }] of slides.entries()) {
      // biome-ignore lint/performance/noAwaitInLoops: pages are added in deck order
      const image = await pdf.embedPng(captures[index])
      const pdfWidth = pxToPt(canvas.width)
      const pdfHeight = pxToPt(canvas.height)
      const pdfPage = pdf.addPage([pdfWidth, pdfHeight])

      pdfPage.drawImage(image, {
        height: pdfHeight,
        width: pdfWidth,
        x: 0,
        y: 0,
      })

      write(`Exported slide: ${id}`)
    }

    const pdfBytes = await pdf.save()

    fs.mkdirSync(path.dirname(outputPath), { recursive: true })
    fs.writeFileSync(outputPath, pdfBytes)
    write(`PDF written to ${outputPath}`)
  }

  return withCanvasSession(
    { port, profile: pdfProfile(colorMode), skipBuild },
    exportPdf
  )
}
