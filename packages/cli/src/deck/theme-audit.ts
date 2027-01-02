import path from "node:path"

import type { SlideTheme } from "@thebuilder/deckard-core"
import { fork } from "css-tree"

import type { LinearColor } from "./css-color.ts"
import { channelDistance, contrast, over, parseColor } from "./css-color.ts"
import type { CssRule } from "./css-rules.ts"
import { customPropertiesOf, readCssRules, splitTopLevel } from "./css-rules.ts"
import { mentionsClass } from "./theme-css.ts"
import type { SourceFile } from "./theme-source.ts"

export interface ThemeAuditInput {
  /** The stylesheets of the `@thebuilder/deckard-core` the deck installed. */
  contract: string
  css: string
  /** The deck's own components and styles, for the parts and tokens it adds. */
  deckSources?: SourceFile[]
  /** Whether a path the stylesheet names in url() is a file. */
  hasFile?: (relativePath: string) => boolean
  /** A stylesheet this one imports, such as a typeface. */
  readImport?: (relativePath: string) => string | null
  theme: SlideTheme
  themeCssPath: string
}

interface ThemeAudit {
  /** Worth a look, and not a reason to fail. */
  notes: string[]
  problems: string[]
}

type Tokens = Map<string, string>

const partPattern = /data-(?:slide|stat)-[\w-]+/gu
const selectorPartPattern = /\[\s*(data-(?:slide|stat)-[\w-]+)/gu
const tokenPattern = /--[\w-]+/gu
const registeredPropertyPattern = /@property\s+(--[\w-]+)/gu
const relativeUrlPattern = /url\(\s*["']?(\.{1,2}\/[^"')]+)["']?\s*\)/gu
const relativeImportPattern =
  /@import\s+(?:url\(\s*)?["']?(\.{1,2}\/[^"')]+\.css)/gu
const roleSelectorPattern =
  /\[\s*data-slide-background\s*=\s*["']?(hero|breaker|statement|closing)["']?\s*\]/gu
const darkPattern = /\bdark\b/u
// Tailwind writes these onto :root itself, so the deck's source need not.
const tailwindTokenPattern =
  /^--(?:animate|aspect|blur|breakpoint|color|container|default|ease|font|leading|perspective|radius|shadow|spacing|text|tracking|tw)(?:-|$)/u
const inkDeclaration = /^(?:color|--foreground)\s*:/u
const maxVarDepth = 20

function unique<Value>(values: Iterable<Value>): Value[] {
  return [...new Set(values)]
}

function matches(source: string, pattern: RegExp): string[] {
  return [...source.matchAll(pattern)].map((match) => match[1] ?? match[0])
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row]

    for (let column = 1; column <= right.length; column += 1) {
      current.push(
        Math.min(
          previous[column] + 1,
          current[column - 1] + 1,
          previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1)
        )
      )
    }

    previous = current
  }

  return previous[right.length]
}

function suggestion(name: string, known: Iterable<string>): string {
  const [best] = unique(known)
    .map((candidate) => ({
      candidate,
      distance: editDistance(name, candidate),
    }))
    .sort((left, right) => left.distance - right.distance)

  return best && best.distance <= Math.max(2, name.length * 0.12)
    ? ` Did you mean ${best.candidate}?`
    : ""
}

const importantPattern = /\s*!\s*important$/iu

const functionPattern = /([\w-]+)\(/gu
const relativeColorPattern = /\(\s*from\s/u
// CSS Modules: a property and two rules of its own, compiled away.
const moduleSelector = /^:(?:export|import)\b/u

// A value browsers take that css-tree does not know.
const { lexer } = fork({ properties: { appearance: "| base-select" } })

// Functions css-tree cannot judge: the ones that stand in for any value, and two
// whose grammar it has wrong. One it has never heard of, such as Tailwind's
// --spacing(), is left alone too.
const opaqueFunctions = new Set([
  "attr",
  "calc-size",
  "circle",
  "env",
  "if",
  "var",
])

function isOpaque(value: string): boolean {
  return (
    relativeColorPattern.test(value) ||
    matches(value, functionPattern).some(
      (name) =>
        opaqueFunctions.has(name) || !lexer.getType(`${name.toLowerCase()}()`)
    )
  )
}

function isKnownProperty(property: string): boolean {
  return (
    property.startsWith("-") ||
    property === "composes" ||
    lexer.getProperty(property) !== null
  )
}

/**
 * Declarations a browser drops: a property that does not exist, or a value it
 * does not take. A value this cannot judge is left alone.
 */
function checkValues(rules: CssRule[], file: string): string[] {
  const problems: string[] = []

  for (const { body, selector } of rules) {
    if (selector.startsWith("@") || moduleSelector.test(selector)) {
      continue
    }

    for (const declaration of splitTopLevel(body, ";")) {
      const colon = declaration.indexOf(":")
      const property = declaration.slice(0, colon).trim()
      const value = declaration
        .slice(colon + 1)
        .trim()
        .replace(importantPattern, "")

      if (
        colon < 1 ||
        declaration.startsWith("--") ||
        declaration.startsWith("@")
      ) {
        continue
      }

      const isKnown = isKnownProperty(property)
      const isTaken =
        isOpaque(value) ||
        property.startsWith("-") ||
        property === "composes" ||
        !lexer.matchProperty(property, value).error

      if (!(isKnown && isTaken)) {
        problems.push(
          `${file} sets "${shorten(`${property}: ${value}`)}" on ${shorten(selector)}, and ${
            isKnown
              ? `${property} does not take that value`
              : `there is no property ${property}`
          }, so the declaration is dropped.`
        )
      }
    }
  }

  return unique(problems)
}

function joined(sources: SourceFile[] = []): string {
  return sources.map(({ source }) => source).join("\n")
}

function shorten(selector: string): string {
  return selector.length > 80 ? `${selector.slice(0, 77)}...` : selector
}

function checkScope(
  rules: CssRule[],
  { theme, themeCssPath }: ThemeAuditInput
) {
  const leaks = rules
    .filter((rule) => !rule.selector.startsWith("@"))
    .flatMap((rule) => splitTopLevel(rule.selector, ","))
    .filter((selector) => !mentionsClass(selector, theme.className))

  return unique(leaks).map(
    (selector) =>
      `${themeCssPath} has a rule for "${shorten(selector)}", which is not scoped to .${theme.className}. It either reaches the page around the slide or matches nothing.`
  )
}

function checkParts(
  rules: CssRule[],
  { contract, deckSources, themeCssPath }: ThemeAuditInput
) {
  const known = new Set([
    ...matches(contract, partPattern),
    ...matches(joined(deckSources), partPattern),
  ])
  const used = rules.flatMap((rule) =>
    matches(rule.selector, selectorPartPattern)
  )

  return unique(used)
    .filter((part) => !known.has(part))
    .map(
      (part) =>
        `${themeCssPath} styles [${part}], which neither the runtime nor a block in this deck renders.${suggestion(part, known)}`
    )
}

// A role reaches the canvas under the name of the variant it falls back to,
// unless the theme animates it.
function checkRoles(
  rules: CssRule[],
  { theme, themeCssPath }: ThemeAuditInput
) {
  const roles = rules.flatMap((rule) =>
    matches(rule.selector, roleSelectorPattern)
  )

  return unique(roles)
    .filter((role) => !Object.hasOwn(theme.motion ?? {}, role))
    .map(
      (role) =>
        `${themeCssPath} selects [data-slide-background="${role}"], which never matches: "${role}" is a role, and theme "${theme.id}" does not name it in \`motion\`. Select [data-slide-role="${role}"] on the canvas.`
    )
}

interface VarRead {
  end: number
  fallback?: string
  name: string
  start: number
}

/** Each var() in a value, a nested fallback's own var() included. */
function readsOf(value: string): VarRead[] {
  const reads: VarRead[] = []
  let start = value.indexOf("var(")

  while (start !== -1) {
    let depth = 1
    let end = start + 4

    for (; end < value.length && depth > 0; end += 1) {
      if (value[end] === "(") {
        depth += 1
      } else if (value[end] === ")") {
        depth -= 1
      }
    }

    const inner = value.slice(start + 4, end - 1)
    const comma = inner.indexOf(",")

    reads.push({
      end,
      fallback: comma === -1 ? undefined : inner.slice(comma + 1).trim(),
      name: (comma === -1 ? inner : inner.slice(0, comma)).trim(),
      start,
    })
    start = value.indexOf("var(", start + 4)
  }

  return reads
}

function checkTokens(
  rules: CssRule[],
  { contract, css, deckSources, themeCssPath }: ThemeAuditInput
) {
  const outside = new Set([
    ...matches(contract, tokenPattern),
    ...matches(joined(deckSources), tokenPattern),
  ])
  const defined = new Set([
    ...rules.flatMap((rule) => [...customPropertiesOf(rule.body).keys()]),
    ...matches(css, registeredPropertyPattern),
  ])
  const reads = rules.flatMap((rule) => readsOf(rule.body))
  const readNames = new Set(reads.map((read) => read.name))

  const missing = unique(
    reads.filter((read) => read.fallback === undefined).map((read) => read.name)
  )
    .filter(
      (name) =>
        !(
          defined.has(name) ||
          outside.has(name) ||
          tailwindTokenPattern.test(name)
        )
    )
    .map(
      (name) =>
        `${themeCssPath} reads var(${name}), which nothing defines, so the declaration is dropped.${suggestion(name, [...defined, ...outside])}`
    )

  const slideTokens = [...outside].filter((token) =>
    token.startsWith("--slide-")
  )
  const unread = [...defined]
    .filter(
      (name) =>
        name.startsWith("--slide-") &&
        !(outside.has(name) || readNames.has(name))
    )
    .map((name) => ({
      meant: suggestion(name, slideTokens),
      message: `${themeCssPath} sets ${name}, which nothing reads.`,
    }))

  // A near miss is a token that lost its value. One that resembles nothing is
  // left over, and leaves the slide as it was.
  return {
    notes: unread
      .filter(({ meant }) => !meant)
      .map(({ message }) => `note: ${message}`),
    problems: [
      ...missing,
      ...unread
        .filter(({ meant }) => meant)
        .map(({ meant, message }) => `${message}${meant}`),
    ],
  }
}

function checkFiles({
  css,
  hasFile,
  readImport,
  themeCssPath,
}: ThemeAuditInput) {
  if (!hasFile) {
    return []
  }

  const imports = unique(matches(css, relativeImportPattern))
  const files = [
    ...imports,
    ...matches(css, relativeUrlPattern),
    ...imports.flatMap((file) =>
      matches(readImport?.(file) ?? "", relativeUrlPattern).map((url) => {
        const resolved = path.posix.join(path.posix.dirname(file), url)

        return resolved.startsWith(".") ? resolved : `./${resolved}`
      })
    ),
  ]

  return unique(files)
    .filter((file) => !hasFile(file))
    .map(
      (file) =>
        `${themeCssPath} loads ${file}, which is not a file. The text falls back to another face and measures differently.`
    )
}

function substitute(
  value: string,
  tokens: Tokens,
  inherited: Tokens,
  depth = 0
): string | null {
  const [read] = readsOf(value)

  if (!read) {
    return value
  }

  const next =
    tokens.get(read.name) ?? inherited.get(read.name) ?? read.fallback

  if (next === undefined || depth > maxVarDepth) {
    return null
  }

  return substitute(
    `${value.slice(0, read.start)}${next}${value.slice(read.end)}`,
    tokens,
    inherited,
    depth + 1
  )
}

// var() resolves on the element that declares it, and what a child inherits is
// the finished value. Each scope is therefore resolved before the next reads it.
function resolveScope(tokens: Tokens, inherited: Tokens): Tokens {
  const resolved = new Map(inherited)

  for (const [name, value] of tokens) {
    const finished = substitute(value, tokens, inherited)

    if (finished !== null) {
      resolved.set(name, finished)
    }
  }

  return resolved
}

function collect(
  rules: CssRule[],
  accepts: (selector: string) => boolean
): Tokens {
  const tokens: Tokens = new Map()

  for (const rule of rules) {
    if (splitTopLevel(rule.selector, ",").some(accepts)) {
      for (const [name, value] of customPropertiesOf(rule.body)) {
        tokens.set(name, value)
      }
    }
  }

  return tokens
}

const accentSelector = '[data-slide-background="accent"]'

interface Palettes {
  accent: Tokens
  sheet: Tokens
}

/** The tokens a slide in one mode computes, on its sheet and on the accent. */
function readPalettes(
  rules: CssRule[],
  contractRules: CssRule[],
  className: string,
  mode: "dark" | "light"
): Palettes {
  const isPalette = (selector: string) => {
    const rest = selector.slice(className.length + 1)

    return (
      selector.startsWith(`.${className}`) &&
      !rest.includes(" [") &&
      !rest.includes("data-slide-background") &&
      !rest.includes("data-slide-role") &&
      !rest.startsWith(" ") &&
      (rest === "" || (mode === "dark" && darkPattern.test(rest)))
    )
  }
  const root = collect(contractRules, (selector) => selector === ":root")
  const canvas = new Map([
    ...root,
    ...collect(contractRules, (selector) => selector === "[data-slide-canvas]"),
    ...collect(rules, isPalette),
  ])
  const sheet = resolveScope(canvas, new Map())
  const field = resolveScope(
    new Map([
      ...canvas,
      ...collect(
        contractRules,
        (selector) =>
          selector.includes("[data-slide-canvas]") &&
          selector.endsWith(accentSelector)
      ),
      ...collect(
        rules,
        (selector) => selector === `.${className}${accentSelector}`
      ),
    ]),
    new Map()
  )
  const isAccentFrame = (prefix: string) => (selector: string) =>
    selector.startsWith(`${prefix}${accentSelector} `) &&
    selector.includes("[data-slide-frame]") &&
    selector.endsWith(")")
  const accent = resolveScope(
    new Map([
      ...collect(contractRules, isAccentFrame("[data-slide-canvas]")),
      ...collect(rules, isAccentFrame(`.${className}`)),
    ]),
    field
  )

  return { accent, sheet }
}

function colorOf(tokens: Tokens, name: string): LinearColor | null {
  const value = tokens.get(name)

  return value === undefined ? null : parseColor(value)
}

const textRatio = 4.5
const markRatio = 3
const surfaces = [
  "--background",
  "--card",
  "--slide-surface",
  "--slide-surface-muted",
]

interface Pair {
  ink: string
  least: number
  on: string
  /** The part that carries the pair. A theme that colors it itself is not judged. */
  part?: RegExp
}

const markerPart = /\[data-slide-list-marker\]/u

const sheetPairs: Pair[] = [
  ...["--foreground", "--muted-foreground"].flatMap((ink) =>
    surfaces.map((on) => ({ ink, least: textRatio, on }))
  ),
  { ink: "--primary-foreground", least: textRatio, on: "--primary" },
  // List numbers and an "ok" status are set in the accent, at a large size.
  {
    ink: "--primary",
    least: markRatio,
    on: "--background",
    part: markerPart,
  },
]

const accentPairs: Pair[] = [
  { ink: "--foreground", least: textRatio, on: "--background" },
  { ink: "--muted-foreground", least: textRatio, on: "--background" },
]

function colorsPart(rules: CssRule[], part: RegExp): boolean {
  return rules.some(
    (rule) =>
      part.test(rule.selector) &&
      splitTopLevel(rule.body, ";").some((declaration) =>
        inkDeclaration.test(declaration)
      )
  )
}

function lowPairs(tokens: Tokens, pairs: Pair[]) {
  const sheet = colorOf(tokens, "--background")

  if (!sheet || sheet.alpha < 1) {
    return []
  }

  return pairs.flatMap((pair) => {
    const on = colorOf(tokens, pair.on)
    const ink = colorOf(tokens, pair.ink)

    if (!(on && ink)) {
      return []
    }

    const under = over(on, sheet)
    const ratio = contrast(over(ink, under), under)

    return ratio < pair.least ? [{ ...pair, ratio }] : []
  })
}

function checkContrast(rules: CssRule[], input: ThemeAuditInput) {
  const { contract, theme, themeCssPath } = input
  const contractRules = readCssRules(contract)
  const judged = sheetPairs.filter(
    ({ part }) => !(part && colorsPart(rules, part))
  )

  return theme.colorModes.flatMap((mode) => {
    const { accent, sheet } = readPalettes(
      rules,
      contractRules,
      theme.className,
      mode
    )
    const describe =
      (where: string) =>
      ({ ink, least, on, ratio }: Pair & { ratio: number }) =>
        `${themeCssPath} sets ${ink} on ${on} at ${ratio.toFixed(1)}:1 in ${mode} mode${where}. It needs ${least}:1 to read from the back of a room.`

    return [
      ...lowPairs(sheet, judged).map(describe("")),
      ...lowPairs(accent, accentPairs).map(
        describe(' on the "accent" background')
      ),
    ]
  })
}

const cardTokens = {
  accent: "--primary",
  background: "--background",
  foreground: "--foreground",
  muted: "--muted-foreground",
} as const
const cardTolerance = 6

/** The share card repeats four colors by hand, so a palette edit leaves it behind. */
function cardNotes(rules: CssRule[], { contract, theme }: ThemeAuditInput) {
  const { card } = theme

  if (!card) {
    return []
  }

  const contractRules = readCssRules(contract)

  return theme.colorModes.flatMap((mode) => {
    const { sheet } = readPalettes(rules, contractRules, theme.className, mode)

    return Object.entries(cardTokens).flatMap(([field, token]) => {
      // customizeTheme puts the deck's own accent on the card.
      if (field === "accent" && theme.accent) {
        return []
      }

      const value = card.colors[mode][field as keyof typeof cardTokens]
      const painted = parseColor(value)
      const declared = colorOf(sheet, token)

      return painted &&
        declared &&
        channelDistance(painted, declared) > cardTolerance
        ? [
            `note: card.colors.${mode}.${field} is ${value}, which is no longer ${token} in the stylesheet. The share card paints the old color.`,
          ]
        : []
    })
  })
}

/**
 * What a theme stylesheet gets wrong that a browser drops without a word: a rule
 * outside the theme, a part or a token nothing knows, a role that never matches,
 * a font that is not there, and text that is hard to read.
 */
export function auditTheme(input: ThemeAuditInput): ThemeAudit {
  const rules = readCssRules(input.css)
  const tokens = checkTokens(rules, input)

  return {
    notes: [...tokens.notes, ...cardNotes(rules, input)],
    problems: [
      ...checkScope(rules, input),
      ...checkParts(rules, input),
      ...checkRoles(rules, input),
      ...tokens.problems,
      ...checkValues(rules, input.themeCssPath),
      ...checkFiles(input),
      ...checkContrast(rules, input),
    ],
  }
}

// How a slide reads a token: var() in CSS or in a style prop, and the two
// spellings Tailwind takes, text-(length:--slide-title-size) and [--x] aside.
const sourceReadPattern =
  /var\(\s*(--[\w-]+)\s*\)|-\((?:[\w-]+:)?(--[\w-]+)\)/gu
const declarationPattern = /(--[\w-]+)\s*:/gu
const blockCommentPattern = /\/\*[\s\S]*?\*\//gu
const lineCommentPattern = /(?<=^|\s)\/\/.*$/gmu
const notNewline = /[^\n]/gu

// Blanked rather than cut, so what is left stays on its line.
function withoutComments({ path: file, source }: SourceFile): string {
  const blank = (comment: string) => comment.replace(notNewline, " ")
  const code = source.replace(blockCommentPattern, blank)

  return file.endsWith(".css") ? code : code.replace(lineCommentPattern, blank)
}

// The tokens a deck gives a value to. Code has many ways to do that, a style
// key, setProperty(), a font's variable, so any mention that does not read the
// token counts.
function tokensSetIn(source: string): string[] {
  return matches(source.replace(sourceReadPattern, " "), tokenPattern)
}

interface SourceAudit extends ThemeAudit {
  /** How many different tokens the deck reads. */
  tokens: number
}

function lineOf(source: string, index: number): number {
  return source.slice(0, index).split("\n").length
}

function readTokens(file: SourceFile) {
  const source = withoutComments(file)

  return [...source.matchAll(sourceReadPattern)].map((match) => ({
    line: lineOf(source, match.index),
    name: match[1] ?? match[2],
  }))
}

// A near miss for a token that exists is a mistake. Otherwise only a --slide-
// token in a stylesheet is: code may read a property that a library sets while
// it runs, or hold CSS that a slide shows.
function checkReads(file: SourceFile, known: Set<string>): string[] {
  return readTokens(file)
    .filter(({ name }) => !(known.has(name) || tailwindTokenPattern.test(name)))
    .map((read) => ({ ...read, meant: suggestion(read.name, known) }))
    .filter(({ meant, name }) => meant || name.startsWith("--slide-"))
    .map(({ line, meant, name }) => {
      const message = `${file.path}:${line} reads ${name}, which nothing defines, so the declaration is dropped.${meant}`

      return meant || file.path.endsWith(".css") ? message : `note: ${message}`
    })
}

function partNotes(
  { path: file, source }: SourceFile,
  known: Set<string>,
  styled: Set<string>
): string[] {
  return [...source.matchAll(partPattern)]
    .filter(([part]) => !(known.has(part) || styled.has(part)))
    .map((match) => ({
      line: lineOf(source, match.index),
      meant: suggestion(match[0], known),
      part: match[0],
    }))
    .filter(({ meant }) => meant)
    .map(
      ({ line, meant, part }) =>
        `note: ${file}:${line} names ${part}, which no stylesheet selects.${meant}`
    )
}

/** The same questions asked of the deck's own slides, blocks, and styles. */
export function auditSources({
  contract,
  css,
  deckSources = [],
}: Pick<ThemeAuditInput, "contract" | "css" | "deckSources">): SourceAudit {
  const own = joined(deckSources)
  const shared = `${contract}\n${css}`
  const tokens = new Set([
    ...matches(contract, declarationPattern),
    ...tokensSetIn(css),
    ...tokensSetIn(own),
  ])
  const parts = new Set(matches(shared, partPattern))
  const styled = new Set(matches(own, selectorPartPattern))

  const reads = deckSources.flatMap((file) => checkReads(file, tokens))

  return {
    notes: unique([
      ...reads.filter((message) => message.startsWith("note:")),
      ...deckSources.flatMap((file) => partNotes(file, parts, styled)),
    ]),
    problems: unique([
      ...reads.filter((message) => !message.startsWith("note:")),
      ...deckSources.flatMap((file) =>
        file.path.endsWith(".css")
          ? checkValues(readCssRules(file.source), file.path)
          : []
      ),
    ]),
    tokens: new Set(
      deckSources.flatMap((file) => readTokens(file).map(({ name }) => name))
    ).size,
  }
}
