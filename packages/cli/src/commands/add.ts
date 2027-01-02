import fs from "node:fs"
import type { ParsedArgs } from "../args.ts"
import {
  applyBuiltInTheme,
  deckSourcePath,
  findThemeImport,
} from "../deck/deck-source.ts"
import {
  builtInThemes,
  defaultTheme,
  hasLocalTheme,
  isBuiltInTheme,
  localThemeDirectory,
  moveLocalThemeAdvice,
} from "../deck/theme-source.ts"
import { write } from "../output.ts"
import { projectPath } from "../project.ts"
import { addBlocks } from "./add-blocks.ts"

const kinds = ["block", "blocks", "theme"] as const

// The names an error message reaches for come off the shipped list, so a theme
// that is removed cannot be left behind in the advice for switching to one.
const exampleTheme = defaultTheme
const otherExampleTheme =
  builtInThemes.find((name) => name !== exampleTheme) ?? exampleTheme

// The built-in themes are named exports of @thebuilder/deckard-themes, which the
// deck already has, so switching one edits the import in deck/deck.ts.
function switchTheme(name: string): void {
  if (!isBuiltInTheme(name)) {
    throw new Error(
      `"${name}" is not a Deckard theme. The built-ins are ${builtInThemes.join(", ")}.`
    )
  }

  const file = projectPath(deckSourcePath)
  let source: string

  try {
    source = fs.readFileSync(file, "utf8")
  } catch (error) {
    throw new Error(
      `No ${deckSourcePath} here. Run this from the deck root, next to package.json.`,
      { cause: error }
    )
  }

  const current = findThemeImport(source)

  if (current?.kind === "builtin" && current.name === name) {
    write(`${deckSourcePath} already uses the ${name} theme.`)
    return
  }

  fs.writeFileSync(file, applyBuiltInTheme(source, name))

  write(`${deckSourcePath} now uses the ${name} theme.`)

  if (hasLocalTheme()) {
    write(
      `${localThemeDirectory} is still on disk and nothing imports it any more. ${moveLocalThemeAdvice}`
    )
  }
}

export function runAdd(args: ParsedArgs): void {
  const [kind, name, ...rest] = args.positionals

  if (!(kinds as readonly string[]).includes(kind)) {
    throw new Error(
      `deckard add takes ${kinds.join(", ")}, not "${kind ?? ""}". Try: deckard add theme ${exampleTheme}`
    )
  }

  if (kind === "blocks") {
    if (name) {
      throw new Error(
        `deckard add blocks takes no name. Try: deckard add block ${name}`
      )
    }

    addBlocks(undefined, args)
    return
  }

  if (!name) {
    throw new Error(
      `deckard add ${kind} needs a name, such as ${kind === "theme" ? `${exampleTheme} or ${otherExampleTheme}` : "typography or metrics"}.`
    )
  }

  if (rest.length > 0) {
    throw new Error(
      `deckard add ${kind} takes one name, and got ${[name, ...rest].join(", ")}.`
    )
  }

  if (kind === "theme") {
    switchTheme(name)
    return
  }

  addBlocks(name, args)
}
