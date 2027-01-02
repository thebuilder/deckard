import fs from "node:fs"
import path from "node:path"

import type { BuiltInThemeId } from "@thebuilder/deckard-themes/ids"

import { inSource, projectPath, resolveFromProject } from "../project.ts"
import { defaultThemeId, themeIds } from "./built-in-themes.ts"
import type { ThemeImportKind } from "./deck-source.ts"
import { deckSourcePath, findThemeImport } from "./deck-source.ts"

// The names and the default are decided in @thebuilder/deckard-themes/ids and copied into
// ./built-in-themes.ts by the build. Nothing the CLI ships imports the theme
// package at runtime, so it installs on its own; the copy is generated rather
// than kept by hand.
export const builtInThemes = themeIds

export type BuiltInTheme = BuiltInThemeId

export const defaultTheme: BuiltInTheme = defaultThemeId

export const localThemeDirectory = inSource("deck/theme")

export interface ThemeStylesheet {
  css: string | null
  /** Where the file is, for the paths it names in url(). */
  directory?: string
  source: string
}

export function isBuiltInTheme(name: string): name is BuiltInTheme {
  return (builtInThemes as readonly string[]).includes(name)
}

export function hasLocalTheme(): boolean {
  return fs.existsSync(projectPath(localThemeDirectory))
}

// A directory left on disk is not a decision. deck/deck.ts names the theme the
// deck renders, so a stale deck/theme beside a built-in import is read by
// nothing, this included.
export const moveLocalThemeAdvice = `Move or delete ${localThemeDirectory} first: a deck has one theme, and nothing writes over that directory.`

export function themeStylesheetKind(
  deckSource: string | null,
  localThemeExists: boolean
): ThemeImportKind {
  const imported = deckSource ? findThemeImport(deckSource) : null

  if (imported) {
    return imported.kind
  }

  return localThemeExists ? "local" : "builtin"
}

export const themesPackage = "@thebuilder/deckard-themes"

// The presets ship inside the package the deck installed, so their source is
// wherever that copy landed rather than anywhere in the deck.
export function builtInThemePath(name: string, ...segments: string[]): string {
  const manifest = resolveFromProject(`${themesPackage}/package.json`)

  if (!manifest) {
    throw new Error(
      `${themesPackage} does not resolve from this directory. Install it, and run this from the deck root, next to package.json.`
    )
  }

  return path.join(path.dirname(manifest), "dist", name, ...segments)
}

export function readIfPresent(file: string): string | null {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null
}

// A deck reads its theme from one of two places, and every check that inspects
// the stylesheet has to name the one it actually read. Which one that is comes
// from the import in deck/deck.ts, never from whatever is on disk.
export function readThemeStylesheet(themeId: string): ThemeStylesheet {
  const local = path.join(localThemeDirectory, "theme.css")
  const kind = themeStylesheetKind(
    readIfPresent(projectPath(deckSourcePath)),
    hasLocalTheme()
  )

  if (kind === "local") {
    return {
      css: readIfPresent(projectPath(local)),
      directory: projectPath(localThemeDirectory),
      source: local,
    }
  }

  if (!isBuiltInTheme(themeId)) {
    return { css: null, source: local }
  }

  return {
    css: readIfPresent(builtInThemePath(themeId, "theme.css")),
    directory: builtInThemePath(themeId),
    source: `${themesPackage}/${themeId}`,
  }
}

const sourceDirectories = [
  "app",
  "components",
  "deck",
  "hooks",
  "lib",
  "src",
  "styles",
]
const stylesheetImport = /^@import "(\.\/[^"]+)";/gmu
const sourceFile = /\.(?:css|jsx?|mdx|tsx?)$/u
const testFile = /\.(?:spec|test)\.[jt]sx?$/u

/**
 * The tokens and parts of the runtime the deck installed: its stylesheet, and
 * the ones beside it that it imports.
 */
export function readThemeContract(): string | null {
  const file = resolveFromProject("@thebuilder/deckard-core/styles.css")
  const css = file ? readIfPresent(file) : null

  if (!(file && css)) {
    return css
  }

  const imported = [...css.matchAll(stylesheetImport)].map(
    ([, name]) => readIfPresent(path.join(path.dirname(file), name)) ?? ""
  )

  return [css, ...imported].join("\n")
}

export interface SourceFile {
  path: string
  source: string
}

/**
 * Everything the deck writes itself, its theme aside: a block of its own may
 * render parts and read tokens the runtime knows nothing of.
 */
export function readDeckSources(): SourceFile[] {
  const theme = projectPath(localThemeDirectory)

  return sourceDirectories
    .map((directory) => projectPath(directory))
    .filter((directory) => fs.existsSync(directory))
    .flatMap((directory) =>
      fs
        .readdirSync(directory, { recursive: true })
        .map((entry) => path.join(directory, String(entry)))
    )
    .filter(
      (file) =>
        sourceFile.test(file) &&
        !testFile.test(file) &&
        !file.startsWith(`${theme}${path.sep}`) &&
        !file.includes(`${path.sep}node_modules${path.sep}`)
    )
    .map((file) => ({
      path: path.relative(projectPath(), file),
      source: fs.readFileSync(file, "utf8"),
    }))
}
