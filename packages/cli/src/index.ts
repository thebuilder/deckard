#!/usr/bin/env node
import fs from "node:fs"
import process from "node:process"
import type { FlagSpec, ParsedArgs } from "./args.ts"
import { parseArgs } from "./args.ts"
import { runAdd } from "./commands/add.ts"
import { runCheckOverflow } from "./commands/check-overflow.ts"
import { runContactSheet } from "./commands/contact-sheet.ts"
import { runDoctor } from "./commands/doctor.ts"
import { runEject } from "./commands/eject.ts"
import { runExportPdf } from "./commands/export-pdf.ts"
import { runInit } from "./commands/init.ts"
import { runScreenshots } from "./commands/screenshots.ts"
import { runValidate } from "./commands/validate.ts"
import { builtInThemes, defaultTheme } from "./deck/theme-source.ts"
import { fail, write } from "./output.ts"

const { version } = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")
) as { version: string }

const helpFlags = ["--help", "-h"]
const previewFlags = ["dark", "light", "skip-build"]

const specs: Record<string, FlagSpec> = {
  add: { booleans: ["yes"], strings: ["registry"] },
  "check-overflow": {
    booleans: previewFlags,
    lists: ["slide"],
    strings: ["port"],
  },
  "contact-sheet": { strings: ["columns", "from"] },
  doctor: {},
  eject: { strings: ["as", "theme"] },
  export: { booleans: ["dark", "skip-build"], strings: ["port"] },
  init: {
    booleans: ["empty"],
    onByDefault: ["git", "install"],
    strings: [
      "cli-tarball",
      "core-tarball",
      "package-manager",
      "registry",
      "theme",
      "themes-tarball",
    ],
  },
  screenshots: {
    booleans: [...previewFlags, "sheet"],
    lists: ["slide"],
    strings: ["columns", "max", "out", "port"],
  },
  validate: { strings: ["registry"] },
}

// Flag descriptions start in this column and wrap under themselves, so a list
// the themes package grows keeps the shape the rest of the help has.
const helpIndent = " ".repeat(33)
const helpWidth = 78

function wrapHelp(text: string): string {
  const lines: string[] = []
  let line = ""

  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word

    if (helpIndent.length + next.length > helpWidth) {
      lines.push(line)
      line = word
      continue
    }

    line = next
  }

  lines.push(line)

  return lines.join(`\n${helpIndent}`)
}

function themeChoices(): string {
  const names = [
    defaultTheme,
    ...builtInThemes.filter((name) => name !== defaultTheme),
  ]
  const last = names.length - 1
  const listed = names
    .map((name, index) => (index === last ? `or ${name}` : `${name},`))
    .join(" ")

  return wrapHelp(`${listed} (default ${defaultTheme})`)
}

const help = `deckard ${version}

  deckard init <dir>          create a deck: a Next.js app with slides, a theme, and the checks
    --theme <name>               ${themeChoices()}
    --empty                      two slides instead of the sample deck
    --package-manager <name>     npm, pnpm, yarn, or bun (default: the one that ran init)
    --no-install                 write the files and stop
    --no-git                     skip git init and the first commit
    --core-tarball <path>        install @thebuilder/deckard-core from a local tarball
    --cli-tarball <path>         install @thebuilder/deckard-cli from a local tarball
    --themes-tarball <path>      install @thebuilder/deckard-themes from a local tarball
    --registry <url>             the @deckard registry for components.json

  deckard validate           load the deck, check its slides, and check its theme for
                             contrast, misspelled names, and missing fonts
    --registry <path>            also check a shadcn registry.json

  deckard doctor             check node, the package, the stylesheet, the deck, and the routes

  deckard check-overflow     fail on slides the canvas clips, in both color modes
    --light, --dark              one mode instead of both
    --slide <ids>                these slides only, such as intro,figures
  deckard screenshots        one PNG per slide at canvas size, into out/screenshots
    --light                      the light deck instead of the dark one
    --slide <ids>                these slides only, such as intro,figures
    --max <n>                    stop after n slides
    --out <dir>                  another directory, to keep the last set
    --sheet                      the contact sheet too, --columns included
  deckard export pdf         one PDF page per slide, into out/slides.pdf
    --dark                       export the dark deck instead of the light one

  Those three build the app and serve it. They take --port <n> and --skip-build.

  deckard contact-sheet      every screenshot in one grid, into out/contact-sheet.png
    --columns <n>                columns in the grid (default 4)
    --from <dir>                 the set that screenshots --out wrote, into <dir>-sheet.png

  contact-sheet builds nothing. It reads the screenshots and the color mode
  they were captured in, so run deckard screenshots first.

  deckard add theme <name>   point deck/deck.ts at another built-in theme
  deckard eject theme        copy the built-in the deck uses into deck/theme, yours to edit
    --as <name>                  give the copy its own name: the class, the id, and THEME.md
    --theme <name>               name it, when deck.ts does not import the theme directly
  deckard add block <name>   install a block from the registry, into app/slides/blocks
    --registry <url>             a registry URL carrying a {name} placeholder
    --yes                        overwrite the files it installs without asking

Every command except init runs against the deck in the current directory.
`

async function dispatch(argv: string[]): Promise<void> {
  const [name, ...rest] = argv

  if (
    !name ||
    name === "help" ||
    argv.some((entry) => helpFlags.includes(entry))
  ) {
    write(help)
    return
  }

  if (name === "--version" || name === "-v") {
    write(version)
    return
  }

  const spec = specs[name]

  if (!spec) {
    throw new Error(
      `Unknown command "${name}". Run deckard --help for the list.`
    )
  }

  const args = parseArgs(rest, spec)

  switch (name) {
    case "add":
      return await runAdd(args)
    case "check-overflow":
      return await runCheckOverflow(args)
    case "contact-sheet":
      return await runContactSheet(args)
    case "doctor":
      return await runDoctor()
    case "eject":
      return await runEject(args)
    case "export":
      return await runExport(args.positionals[0], args)
    case "init":
      return runInit(args, version)
    case "screenshots":
      return await runScreenshots(args)
    default:
      return await runValidate(args)
  }
}

function runExport(
  format: string | undefined,
  args: ParsedArgs
): Promise<void> {
  if (format !== "pdf") {
    throw new Error("deckard export takes one format: deckard export pdf")
  }

  return runExportPdf(args)
}

// `deckard --help | head` closes the pipe while there is more to print. That is
// the reader being done, not a failure.
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EPIPE") {
    process.exit()
  }

  throw error
})

dispatch(process.argv.slice(2)).catch(fail)
