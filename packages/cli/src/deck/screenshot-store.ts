import fs from "node:fs"
import path from "node:path"

import { deckPackageManager, runScript } from "../package-manager.ts"
import { projectRoot } from "../project.ts"

export interface ScreenshotEntry {
  file: string
  href: string
  id: string
  number: number
  title: string
}

export interface ScreenshotManifest {
  canvas: { height: number; width: number }
  colorMode: string
  slides: ScreenshotEntry[]
}

export const screenshotDirectory = path.resolve(projectRoot, "out/screenshots")

export function resolveScreenshotDirectory(directory?: string): string {
  return directory ? path.resolve(projectRoot, directory) : screenshotDirectory
}

/** Beside the set it shows, so a set's directory holds its slides alone. */
export function contactSheetPath(directory: string): string {
  const name =
    directory === screenshotDirectory
      ? "contact-sheet.png"
      : `${path.basename(directory)}-sheet.png`

  return path.join(path.dirname(directory), name)
}

const manifestPath = (directory: string) =>
  path.join(directory, "manifest.json")

function parseManifest(directory: string): ScreenshotManifest | null {
  try {
    const manifest = JSON.parse(
      fs.readFileSync(manifestPath(directory), "utf8")
    ) as Partial<ScreenshotManifest>

    return manifest.canvas && Array.isArray(manifest.slides)
      ? (manifest as ScreenshotManifest)
      : null
  } catch {
    return null
  }
}

export function writeManifest(
  directory: string,
  manifest: ScreenshotManifest
): void {
  fs.writeFileSync(
    manifestPath(directory),
    `${JSON.stringify(manifest, null, 2)}\n`
  )
}

export function readManifest(directory: string): ScreenshotManifest {
  const manifest = parseManifest(directory)

  if (!manifest) {
    throw new Error(
      `No screenshots at ${directory}. Run: ${runScript(deckPackageManager(projectRoot), "deck:screenshots")}`
    )
  }

  return manifest
}

/**
 * A directory named with --out can be any directory, so one that holds files
 * this command did not write is refused.
 */
export function assertScreenshotDirectory(directory: string): void {
  if (directory === screenshotDirectory || !fs.existsSync(directory)) {
    return
  }

  if (fs.readdirSync(directory).length > 0 && !parseManifest(directory)) {
    throw new Error(
      `${directory} holds files that deckard screenshots did not write. Pass --out a new or empty directory.`
    )
  }
}

export function resetScreenshotDirectory(directory: string): void {
  assertScreenshotDirectory(directory)

  if (directory === screenshotDirectory) {
    fs.rmSync(directory, { force: true, recursive: true })
  } else {
    // The last run's files, by name. Anything put next to them stays.
    for (const { file } of parseManifest(directory)?.slides ?? []) {
      fs.rmSync(path.join(directory, path.basename(file)), { force: true })
    }
  }

  fs.mkdirSync(directory, { recursive: true })
}
