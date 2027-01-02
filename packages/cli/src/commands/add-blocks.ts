import fs from "node:fs"
import path from "node:path"
import type { ParsedArgs } from "../args.ts"
import { booleanFlag } from "../args.ts"
import { templatePath } from "../init/scaffold.ts"
import { write } from "../output.ts"
import { inSource, projectPath } from "../project.ts"

const blocksPath = "app/slides/blocks"
const blocksDirectory = inSource(blocksPath)
const barrel = "index.ts"
const extension = ".tsx"

// A block that draws a title imports the typography file beside it.
const blockImport = /from "@\/app\/slides\/blocks\/([\w-]+)"/gu

export interface BlockFile {
  name: string
  source: string
}

interface BlockPlan {
  /** Edited in the deck, and left that way. */
  kept: string[]
  /** Already what the CLI ships. */
  unchanged: string[]
  written: BlockFile[]
}

interface BlockRequest {
  overwrite: boolean
  read: (name: string) => string | null
  shipped: BlockFile[]
  /** One file, or every one of them and the barrel. */
  wanted?: string
}

// Git may check a file out with Windows line ends, which is not an edit.
function isSame(current: string, shipped: string): boolean {
  return current.replaceAll("\r\n", "\n") === shipped
}

function importsOf({ source }: BlockFile): string[] {
  return [...source.matchAll(blockImport)].map(([, name]) => name + extension)
}

/** What installing a block, or all of them, does to the files a deck has. */
export function planBlocks({
  overwrite,
  read,
  shipped,
  wanted,
}: BlockRequest): BlockPlan {
  const plan: BlockPlan = { kept: [], unchanged: [], written: [] }
  const target = shipped.find(({ name }) => name === wanted)
  const needed = target ? importsOf(target) : []
  const files = target
    ? shipped.filter((file) => file === target || needed.includes(file.name))
    : shipped

  for (const file of files) {
    const current = read(file.name)
    const isAskedFor = !target || file === target

    if (current !== null && isSame(current, file.source)) {
      plan.unchanged.push(file.name)
    } else if (current === null || (overwrite && isAskedFor)) {
      plan.written.push(file)
    } else {
      plan.kept.push(file.name)
    }
  }

  return plan
}

function shippedBlocks(): BlockFile[] {
  const directory = templatePath(blocksPath)

  return fs
    .readdirSync(directory)
    .sort()
    .map((name) => ({
      name,
      source: fs.readFileSync(path.join(directory, name), "utf8"),
    }))
}

function readInstalled(name: string): string | null {
  const file = projectPath(blocksDirectory, name)

  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null
}

/** Copies one block, or every block when no name is given, into the deck. */
export function addBlocks(name: string | undefined, args: ParsedArgs): void {
  const shipped = shippedBlocks()
  const names = shipped
    .filter((file) => file.name !== barrel)
    .map((file) => path.basename(file.name, extension))

  if (name && !names.includes(name)) {
    throw new Error(
      `"${name}" is not a Deckard block file. They are ${names.join(", ")}.`
    )
  }

  if (!fs.existsSync(projectPath(inSource("app")))) {
    throw new Error(
      "No app directory here. Run this from the deck root, next to package.json."
    )
  }

  const plan = planBlocks({
    overwrite: booleanFlag(args, "overwrite"),
    read: readInstalled,
    shipped,
    wanted: name && name + extension,
  })

  fs.mkdirSync(projectPath(blocksDirectory), { recursive: true })

  for (const file of plan.written) {
    fs.writeFileSync(projectPath(blocksDirectory, file.name), file.source)
    write(`Wrote ${blocksDirectory}/${file.name}`)
  }

  for (const file of plan.unchanged) {
    write(`${blocksDirectory}/${file} is already up to date`)
  }

  for (const file of plan.kept) {
    const next =
      file === barrel
        ? "Add any export it is missing by hand."
        : `To replace it: deckard add block ${path.basename(file, extension)} --overwrite`

    write(
      `Kept ${blocksDirectory}/${file}, which differs from the shipped one. ${next}`
    )
  }
}
