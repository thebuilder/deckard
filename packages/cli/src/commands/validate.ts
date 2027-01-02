import fs from "node:fs"
import path from "node:path"
import process from "node:process"
import type { Section, ThemeContext } from "../deck/deck-checks.ts"
import {
  checkDeckStyles,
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
import { inSource, projectPath } from "../project.ts"

function hasSlideModule(sourcePath: string) {
  return fs.existsSync(projectPath(inSource("deck"), sourcePath))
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

export async function runValidate(): Promise<void> {
  const sections = await deckSections()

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
