const commentPattern = /\/\*[\s\S]*?\*\//g
const layerBlock = /@layer\b[^;{]*\{/u
const opaqueAtRule = /^@(?:font-face|keyframes|property|page|counter-style)\b/u

export interface CssRule {
  body: string
  /** The rule's own selector, with a nested rule's parents resolved into it. */
  selector: string
}

function nestedSelector(parent: string, own: string): string {
  if (!parent || own.startsWith("@")) {
    return own
  }

  const scope =
    splitTopLevel(parent, ",").length > 1 ? `:is(${parent})` : parent

  return splitTopLevel(own, ",")
    .map((part) =>
      part.includes("&") ? part.replaceAll("&", scope) : `${scope} ${part}`
    )
    .join(", ")
}

/** Where a block that opens at `open` closes, quotes skipped. */
function closingBrace(source: string, open: number): number {
  let depth = 0
  let quote = ""

  for (let index = open; index < source.length; index += 1) {
    const character = source[index]

    if (quote) {
      if (character === quote) {
        quote = ""
      }
    } else if (character === '"' || character === "'") {
      quote = character
    } else if (character === "{") {
      depth += 1
    } else if (character === "}") {
      depth -= 1

      if (depth === 0) {
        return index
      }
    }
  }

  return source.length
}

function readBlock(source: string, parent: string, rules: CssRule[]): string {
  let declarations = ""
  let cursor = 0

  while (cursor < source.length) {
    const open = source.indexOf("{", cursor)

    if (open === -1) {
      break
    }

    const before = source.slice(cursor, open)
    const start = before.lastIndexOf(";") + 1
    const prelude = before.slice(start).trim().replaceAll(/\s+/gu, " ")
    const close = closingBrace(source, open)
    const body = source.slice(open + 1, close)

    declarations += before.slice(0, start)

    if (opaqueAtRule.test(prelude)) {
      rules.push({ body, selector: prelude })
    } else if (prelude.startsWith("@")) {
      // A grouping rule, such as @layer or @media: what is in it applies to the
      // selector around it.
      const own = readBlock(body, parent, rules)

      if (parent && own.trim()) {
        rules.push({ body: own, selector: parent })
      }
    } else {
      const selector = nestedSelector(parent, prelude)
      const at = rules.length
      const own = readBlock(body, selector, rules)

      rules.splice(at, 0, { body: own, selector })
    }

    cursor = close + 1
  }

  return declarations + source.slice(cursor)
}

/** Every rule in a stylesheet, flat, with grouping and nesting taken apart. */
export function readCssRules(css: string): CssRule[] {
  const rules: CssRule[] = []

  readBlock(css.replaceAll(commentPattern, ""), "", rules)

  return rules
}

/** The stylesheet without its `@layer` blocks. */
export function withoutLayers(css: string): string {
  const source = css.replaceAll(commentPattern, "")
  const [layer] = layerBlock.exec(source) ?? []

  if (!layer) {
    return source
  }

  const start = source.indexOf(layer)
  const close = closingBrace(source, start + layer.length - 1)

  return source.slice(0, start) + withoutLayers(source.slice(close + 1))
}

/** Splits on `separator` outside brackets and quotes. */
export function splitTopLevel(source: string, separator: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote = ""
  let start = 0

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]

    if (quote) {
      if (character === quote) {
        quote = ""
      }
    } else if (character === '"' || character === "'") {
      quote = character
    } else if ("([".includes(character)) {
      depth += 1
    } else if (")]".includes(character)) {
      depth -= 1
    } else if (character === separator && depth === 0) {
      parts.push(source.slice(start, index))
      start = index + 1
    }
  }

  parts.push(source.slice(start))

  return parts.map((part) => part.trim()).filter(Boolean)
}

/** The custom properties a rule declares, the last one winning. */
export function customPropertiesOf(body: string): Map<string, string> {
  const properties = new Map<string, string>()

  for (const declaration of splitTopLevel(body, ";")) {
    const colon = declaration.indexOf(":")

    if (declaration.startsWith("--") && colon > 0) {
      properties.set(
        declaration.slice(0, colon).trim(),
        declaration.slice(colon + 1).trim()
      )
    }
  }

  return properties
}
