import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import process from "node:process"

// The CLI lives outside the deck it works on, so the app is wherever the
// command was invoked from. A package script runs with its package as cwd.
export const projectRoot = process.cwd()

export function projectPath(...segments: string[]): string {
  return path.join(projectRoot, ...segments)
}

/**
 * Where app/, deck/, and the "@/" alias start: the root, or src/ in an app that
 * keeps its code there. Next.js reads a root app/ first, so this does too.
 */
export function sourceDirectory(root: string): "" | "src" {
  const has = (...segments: string[]) =>
    fs.existsSync(path.join(root, ...segments))

  return !has("app") && has("src", "app") ? "src" : ""
}

/**
 * Where deck/ is: beside app/, or at the root of an app that keeps the rest of
 * its code in src/.
 */
export function deckDirectory(root: string): "" | "src" {
  const has = (...segments: string[]) =>
    fs.existsSync(path.join(root, ...segments))

  return has("deck") && !has("src", "deck") ? "" : sourceDirectory(root)
}

/** A path under those directories, from the project root, for reading and for messages. */
export function inSource(relativePath: string): string {
  const directory = relativePath.startsWith("deck")
    ? deckDirectory(projectRoot)
    : sourceDirectory(projectRoot)

  return path.posix.join(directory, relativePath)
}

// Resolved against the deck, not against the CLI: the app installs its own
// @thebuilder/deckard-core, and that copy is the one the build compiles against.
export function resolveFromProject(specifier: string): string | null {
  try {
    return createRequire(projectPath("package.json")).resolve(specifier)
  } catch {
    return null
  }
}
