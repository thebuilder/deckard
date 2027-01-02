import fs from "node:fs"
import process from "node:process"
import type { Deck, DeckRoutes } from "@thebuilder/deckard-core"

import {
  readCssRules,
  splitTopLevel,
  withoutLayers,
} from "../deck/css-rules.ts"
import { loadDeck } from "../deck/deck-module.ts"
import { toolingPackages } from "../deck/tooling.ts"
import { write } from "../output.ts"
import {
  addCommand,
  addDevCommand,
  deckPackageManager,
} from "../package-manager.ts"
import {
  inSource,
  projectPath,
  projectRoot,
  resolveFromProject,
} from "../project.ts"

interface Check {
  detail: string
  fix?: string
  name: string
  ok: boolean
}

// The range vite declares, which loads the deck for validate and doctor. Each
// entry is a floor inside its own major, and the last one is open ended.
const nodeFloors = ["20.19.0", "22.12.0"]
const nodeRange = "node 20.19 or newer in the 20 line, or node 22.12 or newer"
const styleImport = '@import "@thebuilder/deckard-core/styles.css"'
const versionPattern = /^(\d+)\.(\d+)\.(\d+)/u

const defaultRoutes: DeckRoutes = {
  overview: false,
  presenter: "/presenter",
  slides: "/slides",
}

interface RouteAdapter {
  adapter: string
  file: string
}

/** The files a deck needs for the routes it configures. */
export function routeAdapters({
  overview,
  presenter,
  slides,
}: DeckRoutes): RouteAdapter[] {
  return [
    {
      adapter: "createSlideRoute",
      file: inSource(`app${slides}/[id]/page.tsx`),
    },
    ...(presenter
      ? [
          {
            adapter: "createPresenterPage",
            file: inSource(`app${presenter}/page.tsx`),
          },
        ]
      : []),
    ...(overview
      ? [
          {
            adapter: "createOverviewPage",
            file: inSource(`app${overview}/page.tsx`),
          },
        ]
      : []),
    { adapter: "createDeckSitemap", file: inSource("app/sitemap.ts") },
    // A deck that moves off /slides usually shares the app with a page at /.
    ...(slides === defaultRoutes.slides
      ? [
          {
            adapter: "createFirstSlideRedirect",
            file: inSource("app/page.tsx"),
          },
        ]
      : []),
  ]
}

function read(relativePath: string): string | null {
  try {
    return fs.readFileSync(projectPath(relativePath), "utf8")
  } catch {
    return null
  }
}

function parts(version: string): number[] {
  const [, major, minor, patch] = versionPattern.exec(version) ?? []

  return [Number(major ?? 0), Number(minor ?? 0), Number(patch ?? 0)]
}

export function meetsMinimum(version: string, minimum: string): boolean {
  const actual = parts(version)
  const wanted = parts(minimum)

  for (const [index, part] of wanted.entries()) {
    if (actual[index] !== part) {
      return actual[index] > part
    }
  }

  return true
}

export function isSupportedNode(version: string): boolean {
  const [major] = parts(version)

  return nodeFloors.some((floor, index) => {
    const isLast = index === nodeFloors.length - 1

    return meetsMinimum(version, floor) && (isLast || parts(floor)[0] === major)
  })
}

function checkNode(): Check {
  return {
    detail: `node ${process.versions.node}`,
    fix: `Deckard needs ${nodeRange}.`,
    name: "node",
    ok: isSupportedNode(process.versions.node),
  }
}

function checkCore(): Check {
  const resolved = resolveFromProject("@thebuilder/deckard-core/package.json")

  if (!resolved) {
    return {
      detail: "@thebuilder/deckard-core does not resolve from this directory",
      fix: `Install it: ${addCommand(deckPackageManager(projectRoot), "@thebuilder/deckard-core")}. Run deckard from the app root, next to package.json.`,
      name: "core",
      ok: false,
    }
  }

  const { version } = JSON.parse(fs.readFileSync(resolved, "utf8")) as {
    version?: string
  }

  return {
    detail: `@thebuilder/deckard-core ${version ?? "unknown"}`,
    name: "core",
    ok: true,
  }
}

// The export commands load these out of the deck rather than shipping them,
// so a deck that wants a PDF or a screenshot has to install them itself.
function checkTooling(): Check {
  const found: string[] = []
  const missing: string[] = []

  for (const name of toolingPackages) {
    const resolved = resolveFromProject(`${name}/package.json`)

    if (resolved) {
      const { version } = JSON.parse(fs.readFileSync(resolved, "utf8")) as {
        version?: string
      }

      found.push(`${name} ${version ?? "unknown"}`)
    } else {
      missing.push(name)
    }
  }

  if (missing.length > 0) {
    return {
      detail: `${missing.join(" and ")} ${missing.length === 1 ? "does" : "do"} not resolve from this directory`,
      fix: `check-overflow, screenshots, contact-sheet, and export pdf load ${missing.join(" and ")} from the deck. Install: ${addDevCommand(deckPackageManager(projectRoot), missing)}`,
      name: "tooling",
      ok: false,
    }
  }

  return {
    detail: found.join(", "),
    name: "tooling",
    ok: true,
  }
}

const stylesheet = inSource("app/globals.css")

const spacing = /(?:^|[;\s])(?:margin|padding)[\w-]*\s*:/u

/** Whether the app clears the spacing of every element outside a cascade layer. */
export function hasUnlayeredReset(css: string): boolean {
  return readCssRules(withoutLayers(css)).some(
    ({ body, selector }) =>
      spacing.test(body) && splitTopLevel(selector, ",").includes("*")
  )
}

function checkStylesheet(): Check {
  const css = read(stylesheet)

  if (css === null) {
    return {
      detail: `${stylesheet} is missing`,
      fix: "The deck stylesheet is imported from the app stylesheet the root layout loads.",
      name: "styles",
      ok: false,
    }
  }

  if (hasUnlayeredReset(css)) {
    return {
      detail: `${stylesheet} sets margin or padding on * outside a cascade layer, which clears the spacing of every slide`,
      fix: "Remove the rule, or wrap it in @layer base { ... }. Deckard resets its own pages and slides.",
      name: "styles",
      ok: false,
    }
  }

  const imported = css.includes(styleImport)

  return {
    detail: imported
      ? `${stylesheet} imports the slide token contract`
      : `${stylesheet} never imports ${styleImport}`,
    fix: `Add ${styleImport}; to ${stylesheet}. It carries the --slide-* tokens, the look of the blocks, and the colors around the slide.`,
    name: "styles",
    ok: imported,
  }
}

function checkRoutes(routes: DeckRoutes): Check {
  const adapters = routeAdapters(routes)
  const missing = adapters.filter((route) => {
    const source = read(route.file)

    return !source?.includes(route.adapter)
  })

  return {
    detail:
      missing.length === 0
        ? `${adapters.length} route files re-export their adapter`
        : missing
            .map((route) => `${route.file} does not use ${route.adapter}`)
            .join("\n"),
    fix: "Route logic lives in @thebuilder/deckard-core/next. Each route file is a re-export of its adapter.",
    name: "routes",
    ok: missing.length === 0,
  }
}

async function checkDeck(): Promise<{ check: Check; deck?: Deck }> {
  try {
    const deck = await loadDeck()

    return {
      check: {
        detail: `${inSource("deck/deck.ts")} loads ${deck.slides.length} slides for "${deck.title}"`,
        name: "deck",
        ok: true,
      },
      deck,
    }
  } catch (error) {
    return {
      check: {
        detail: error instanceof Error ? error.message : String(error),
        fix: "The other checks assume the default routes until the deck loads.",
        name: "deck",
        ok: false,
      },
    }
  }
}

function print(checks: Check[]): void {
  const width = Math.max(...checks.map((check) => check.name.length)) + 2

  for (const check of checks) {
    const lines = [
      check.detail,
      ...(check.ok || !check.fix ? [] : [check.fix]),
    ].flatMap((line) => line.split("\n"))

    for (const [index, line] of lines.entries()) {
      const label =
        index === 0 ? `${check.ok ? "ok" : "FAIL"} ${check.name}` : ""

      write(`${label.padEnd(width + 5)}${line}`)
    }
  }
}

export async function runDoctor(): Promise<void> {
  const { check: deckCheck, deck } = await checkDeck()
  const checks = [
    checkNode(),
    checkCore(),
    checkTooling(),
    checkStylesheet(),
    checkRoutes(deck?.routes ?? defaultRoutes),
    deckCheck,
  ]

  print(checks)

  const failed = checks.filter((check) => !check.ok)

  if (failed.length === 0) {
    write("\ndeckard doctor found nothing wrong")
    return
  }

  process.stderr.write(
    `\ndeckard doctor found ${failed.length} problem${failed.length === 1 ? "" : "s"}\n`
  )
  process.exit(1)
}
