import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { SlideTheme } from "@thebuilder/deckard-core"
import { themeIds } from "@thebuilder/deckard-themes/ids"
import { describe, expect, it } from "vitest"

import { contrast, over, parseColor } from "./css-color.ts"
import { readCssRules } from "./css-rules.ts"
import type { ThemeAuditInput } from "./theme-audit.ts"
import { auditTheme } from "./theme-audit.ts"

const packages = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
)
const contract = fs.readFileSync(path.join(packages, "core/styles.css"), "utf8")

const theme: SlideTheme = {
  className: "test-theme",
  colorModes: ["light", "dark"],
  defaultColorMode: "system",
  id: "test",
}

const palette = `
.test-theme {
  --background: #ffffff; --foreground: #111111; --muted-foreground: #555555;
  --card: #f4f4f4; --muted: #eeeeee; --primary: #1d4ed8;
  --primary-foreground: #ffffff;
}
.test-theme:where(.dark, .dark *) {
  --background: #111111; --foreground: #f5f5f5; --muted-foreground: #bbbbbb;
  --card: #1c1c1c; --muted: #222222; --primary: #93b4ff;
  --primary-foreground: #111111;
}
`

function audit(css: string, input: Partial<ThemeAuditInput> = {}) {
  return auditTheme({
    contract,
    css: palette + css,
    theme,
    themeCssPath: "theme.css",
    ...input,
  })
}

function problems(css: string, input?: Partial<ThemeAuditInput>) {
  return audit(css, input).problems
}

describe("auditTheme", () => {
  it("passes a palette that reads", () => {
    expect(audit("")).toEqual({ notes: [], problems: [] })
  })

  it("names a rule outside the theme's class", () => {
    const [problem, ...rest] = problems(":root { --card: red; }")

    expect(problem).toContain('a rule for ":root"')
    expect(rest).toEqual([])
    expect(problems(".test-theme h1, h2 { color: var(--card) }")[0]).toContain(
      'a rule for "h2"'
    )
  })

  it("names a part nothing renders, and the one it resembles", () => {
    expect(problems(".test-theme [data-slide-tilte] { color: red }")).toEqual([
      "theme.css styles [data-slide-tilte], which neither the runtime nor a block in this deck renders. Did you mean data-slide-title?",
    ])
  })

  it("accepts a part and a token the deck's own code adds", () => {
    expect(
      problems(
        ".test-theme [data-slide-map] { width: var(--map-size); --slide-map-ink: red }",
        {
          deckSource:
            '<div data-slide-map="" style={{ "--map-size": 1, color: "var(--slide-map-ink)" }} />',
        }
      )
    ).toEqual([])
  })

  it("names a misspelled token, read or set", () => {
    expect(problems(".test-theme { --slide-titel-size: 5rem }")[0]).toContain(
      "Did you mean --slide-title-size?"
    )
    expect(
      problems(".test-theme h1 { color: var(--foregruond) }")[0]
    ).toContain("Did you mean --foreground?")
    expect(problems(".test-theme h1 { color: var(--mine, red) }")).toEqual([])
  })

  it("only notes a leftover token that resembles nothing", () => {
    expect(audit(".test-theme { --slide-zebra-count: 4 }")).toEqual({
      notes: ["note: theme.css sets --slide-zebra-count, which nothing reads."],
      problems: [],
    })
  })

  it("names a role selected as a background, unless the theme animates it", () => {
    const css =
      '.test-theme .slide-background[data-slide-background="hero"] { color: red }'

    expect(problems(css)[0]).toContain('Select [data-slide-role="hero"]')
    expect(
      problems(css, { theme: { ...theme, motion: { hero: "aurora" } } })
    ).toEqual([])
  })

  it("names a font that is not there", () => {
    const css =
      '@font-face { font-family: "A"; src: url("./fonts/a.woff2") format("woff2"); }'

    expect(problems(css, { hasFile: () => false })[0]).toContain(
      "./fonts/a.woff2"
    )
    expect(problems(css, { hasFile: () => true })).toEqual([])
  })

  it("measures muted text in each mode", () => {
    const found = problems(
      ".test-theme:where(.dark, .dark *) { --muted-foreground: #444444 }"
    )

    expect(found.length).toBeGreaterThan(0)
    expect(found.every((problem) => problem.includes("in dark mode"))).toBe(
      true
    )
  })

  it("measures the ink on the accent, unless the theme changes it there", () => {
    const pale =
      ".test-theme, .test-theme:where(.dark, .dark *) { --primary: #ffe08a }"
    const found = problems(pale)

    expect(found.join("\n")).toContain('on the "accent" background')
    expect(found.join("\n")).toContain("--primary-foreground on --primary")
  })

  it("leaves the accent alone where the theme colors the part itself", () => {
    const orange =
      ".test-theme { --primary: #ff9d5c; --primary-foreground: #111111 }"

    expect(problems(orange)[0]).toContain("--primary on --background")
    expect(
      problems(
        `${orange} .test-theme [data-slide-list-marker] { color: var(--foreground) }`
      )
    ).toEqual([])
  })

  it("notes a share card the palette has left behind", () => {
    const colors = {
      accent: "#1d4ed8",
      background: "#ffffff",
      foreground: "#111111",
      muted: "#555555",
    }
    const { notes } = audit("", {
      theme: {
        ...theme,
        card: { colors: { dark: colors, light: colors } },
        colorModes: ["light"],
        defaultColorMode: "light",
      } as SlideTheme,
    })

    expect(notes).toEqual([])
    expect(
      audit(".test-theme { --primary: #047857 }", {
        theme: {
          ...theme,
          card: { colors: { dark: colors, light: colors } },
          colorModes: ["light"],
          defaultColorMode: "light",
        } as SlideTheme,
      }).notes[0]
    ).toContain("card.colors.light.accent")
  })

  it.each([...themeIds])("finds nothing wrong with %s", async (id) => {
    const directory = path.join(packages, "themes/src", id)
    const module = (await import(path.join(directory, "index.ts"))) as Record<
      string,
      SlideTheme
    >

    expect(
      auditTheme({
        contract,
        css: fs.readFileSync(path.join(directory, "theme.css"), "utf8"),
        hasFile: (file) => fs.existsSync(path.join(directory, file)),
        theme: module[id],
        themeCssPath: id,
      })
    ).toEqual({ notes: [], problems: [] })
  })
})

describe("readCssRules", () => {
  it("takes grouping and nesting apart", () => {
    const rules = readCssRules(
      '@layer base { .a { color: red; & .b { color: blue } } } .c::before { content: "}" }'
    )

    expect(rules.map((rule) => rule.selector)).toEqual([
      ".a",
      ":is(.a) .b",
      ".c::before",
    ])
    expect(rules[2].body).toContain('"}"')
  })
})

describe("parseColor", () => {
  it("reads the forms a theme uses to the same color", () => {
    const white = parseColor("#ffffff")
    const black = parseColor("oklch(0 0 0)")

    expect(white && black && contrast(white, black)).toBeCloseTo(21, 1)
    expect(parseColor("var(--x)")).toBeNull()
    expect(parseColor("color-mix(in srgb, red, blue)")).toBeNull()
  })

  it("lays a translucent color over what is under it", () => {
    const top = parseColor("rgb(0 0 0 / 50%)")
    const white = parseColor("white")

    if (!(top && white)) {
      throw new Error("Both colors should parse")
    }

    expect(over(top, white).red).toBeCloseTo(0.214, 2)
  })
})
