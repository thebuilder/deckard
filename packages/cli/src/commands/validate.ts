import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import type { ParsedArgs } from "../args.ts"
import { stringFlag } from "../args.ts"
import type {
  RegistryItem,
  Section,
  ThemeContext,
} from "../deck/deck-checks.ts"
import {
  checkDeckStyles,
  checkRegistry,
  checkSlides,
  checkTheme,
  themeBackgrounds,
} from "../deck/deck-checks.ts"
import { loadDeck } from "../deck/deck-module.ts"
import type { ThemeStylesheet } from "../deck/theme-source.ts"
import {
  readDeckSources,
  readIfPresent,
  readThemeContract,
  readThemeStylesheet,
} from "../deck/theme-source.ts"
import { write } from "../output.ts"
import { projectPath, projectRoot } from "../project.ts"

function hasSlideModule(sourcePath: string) {
  return fs.existsSync(projectPath("deck", sourcePath))
}

function registryReader(registryPath: string) {
  return (relativePath: string) => {
    try {
      return fs.readFileSync(
        path.join(path.dirname(registryPath), relativePath),
        "utf8"
      )
    } catch {
      return null
    }
  }
}

function readRegistryItems(registryPath: string): RegistryItem[] {
  if (!fs.existsSync(registryPath)) {
    throw new Error(`No registry file at ${registryPath}.`)
  }

  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8")) as {
    items?: RegistryItem[]
  }

  return registry.items ?? []
}

function themeContext({
  directory,
}: ThemeStylesheet): ThemeContext | undefined {
  const contract = readThemeContract()

  return contract === null
    ? undefined
    : {
        contract,
        deckSources: readDeckSources(),
        hasFile: directory
          ? (file) => fs.existsSync(path.join(directory, file))
          : undefined,
        readImport: directory
          ? (file) => readIfPresent(path.join(directory, file))
          : undefined,
      }
}

async function deckSections(): Promise<Section[]> {
  try {
    const deck = await loadDeck()
    const stylesheet = readThemeStylesheet(deck.theme.id)
    const context = themeContext(stylesheet)

    return [
      checkSlides(
        deck,
        hasSlideModule,
        themeBackgrounds(deck.theme, stylesheet)
      ),
      checkTheme(deck.theme, stylesheet, context),
      ...(context ? [checkDeckStyles(context, stylesheet)] : []),
    ]
  } catch (error) {
    return [
      {
        name: "deck",
        problems: [error instanceof Error ? error.message : String(error)],
        summary: [
          "Raised while loading deck/deck.ts, which resolves deck/slides.tsx and every deck/slides/*.slide.tsx module.",
        ],
      },
    ]
  }
}

function sectionLines(section: Section) {
  return section.problems.length > 0
    ? ["FAILED", ...section.problems, ...section.summary]
    : section.summary
}

function printSections(sections: Section[]) {
  const width = Math.max(...sections.map((section) => section.name.length)) + 2
  const indent = " ".repeat(width)

  for (const section of sections) {
    for (const [index, line] of sectionLines(section).entries()) {
      write(`${index === 0 ? section.name.padEnd(width) : indent}${line}`)
    }
  }
}

// A deck validates its own slides and theme. Only the repository that publishes
// a shadcn registry passes --registry, and its paths are relative to that file.
export async function runValidate(args: ParsedArgs): Promise<void> {
  const registryFlag = stringFlag(args, "registry")
  const registryPath = registryFlag
    ? path.resolve(projectRoot, registryFlag)
    : null

  const sections = [
    ...(await deckSections()),
    ...(registryPath
      ? [
          checkRegistry(
            readRegistryItems(registryPath),
            registryReader(registryPath)
          ),
        ]
      : []),
  ]

  printSections(sections)

  const problems = sections.reduce(
    (total, section) => total + section.problems.length,
    0
  )

  if (problems === 0) {
    write("\ndeckard validate passed")
    return
  }

  process.stderr.write(
    `\ndeckard validate found ${problems} problem${problems === 1 ? "" : "s"}\n`
  )
  process.exit(1)
}
