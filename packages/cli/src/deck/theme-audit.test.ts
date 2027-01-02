import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { SlideTheme } from "@thebuilder/deckard-core"
import { themeIds } from "@thebuilder/deckard-themes/ids"
import { describe, expect, it } from "vitest"

import { contrast, over, parseColor } from "./css-color.ts"
import { readCssRules } from "./css-rules.ts"
import type { ThemeAuditInput } from "./theme-audit.ts"
import { auditSources, auditTheme } from "./theme-audit.ts"

const packages = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
)
const runtimeSheets = [
  "styles.css",
  ...fs
    .readdirSync(path.join(packages, "core/styles"))
    .map((file) => `styles/${file}`),
]
const contract = runtimeSheets
  .map((file) => fs.readFileSync(path.join(packages, "core", file), "utf8"))
  .join("\n")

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
          deckSources: [
            {
              path: "app/map.tsx",
              source:
                '<div data-slide-map="" style={{ "--map-size": 1, color: "var(--slide-map-ink)" }} />',
            },
          ],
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

  it("names a property CSS does not have on a value that reads a token", () => {
    expect(
      problems(".test-theme h1 { colour: var(--foreground) }")[0]
    ).toContain("there is no property colour")
  })

  it.each([
    "clip-path: circle(50%)",
    "color: oklch(from red l c h / 50%)",
    "padding: env(safe-area-inset-bottom)",
    "padding: --spacing(4)",
    "width: calc-size(auto, size)",
    "appearance: base-select",
    "-webkit-app-region: drag",
  ])("takes %s", (declaration) => {
    expect(problems(`.test-theme h1 { ${declaration} }`)).toEqual([])
  })

  it("names a property or a value CSS does not have", () => {
    expect(
      problems(
        ".test-theme h1 { display: gird; widht: 3px; margin: 0 auto !important; color: var(--card) }"
      )
    ).toEqual([
      'theme.css sets "display: gird" on .test-theme h1, and display does not take that value, so the declaration is dropped.',
      'theme.css sets "widht: 3px" on .test-theme h1, and there is no property widht, so the declaration is dropped.',
    ])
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

  it("follows an imported typeface to its files", () => {
    const css = '@import "../fonts/a.css";'
    const readImport = () => 'src: url("./a-latin.woff2");'

    expect(problems(css, { hasFile: () => false })[0]).toContain(
      "../fonts/a.css"
    )
    expect(
      problems(css, { hasFile: (file) => file.endsWith(".css"), readImport })
    ).toEqual([
      "theme.css loads ../fonts/a-latin.woff2, which is not a file. The text falls back to another face and measures differently.",
    ])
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
        readImport: (file) =>
          fs.readFileSync(path.join(directory, file), "utf8"),
        theme: module[id],
        themeCssPath: id,
      })
    ).toEqual({ notes: [], problems: [] })
  })
})

describe("the runtime's own stylesheets", () => {
  it.each(runtimeSheets)("finds nothing wrong with %s", (file) => {
    const source = fs.readFileSync(path.join(packages, "core", file), "utf8")

    expect(
      auditSources({
        contract,
        css: "",
        deckSources: [{ path: file, source }],
      })
    ).toMatchObject({ notes: [], problems: [] })
  })
})

describe("auditSources", () => {
  function sources(source: string) {
    return auditSources({
      contract,
      css: palette,
      deckSources: [{ path: "deck/slides.tsx", source }],
    })
  }

  it("passes the tokens and parts that exist", () => {
    expect(
      sources(
        '<h1 data-slide-title="" className="text-(length:--slide-title-size)" style={{ "--tilt": 1, color: "var(--primary)", rotate: "var(--tilt)" }} />'
      )
    ).toEqual({ notes: [], problems: [], tokens: 3 })
  })

  it("names the line of a token nothing defines", () => {
    expect(
      sources('\n<p className="text-(length:--slide-titel-size)" />').problems
    ).toEqual([
      "deck/slides.tsx:2 reads --slide-titel-size, which nothing defines, so the declaration is dropped. Did you mean --slide-title-size?",
    ])
    expect(sources('"var(--slide-zebra)"')).toMatchObject({
      notes: [expect.stringContaining("deck/slides.tsx:1 reads --slide-zebra")],
      problems: [],
    })
  })

  it.each([
    'style={{ ["--slide-tilt" as string]: "3deg", rotate: "var(--slide-tilt)" }}',
    'el.style.setProperty("--slide-tilt", "3deg"); "var(--slide-tilt)"',
    '{ [`--slide-tilt`]: 1, rotate: "var(--slide-tilt)" }',
    "// was: var(--slide-tilt)",
    "/* rotate: var(--slide-titel-size) */",
  ])("takes the token in %s as set, or as a comment", (source) => {
    expect(sources(source)).toMatchObject({ notes: [], problems: [] })
  })

  it("leaves a property a library sets, and one with a fallback", () => {
    expect(
      sources('"var(--radix-popper-height) var(--slide-zebra, 1px)"').problems
    ).toEqual([])
  })

  it("notes a part that is a near miss for one a theme styles", () => {
    expect(sources('<h1 data-slide-tilte="" />').notes[0]).toContain(
      "Did you mean data-slide-title?"
    )
    expect(sources('<div data-slide-seismograph="" />').notes).toEqual([])
  })
})

describe("readCssRules", () => {
  it("takes grouping and nesting apart", () => {
    const rules = readCssRules(
      '@layer base { .a { color: red; & .b, i { color: blue } } } .c::before { content: "}" }'
    )

    expect(rules.map((rule) => rule.selector)).toEqual([
      ".a",
      ".a .b, .a i",
      ".c::before",
    ])
    expect(rules[2].body).toContain('"}"')
  })

  it("keeps a list of parents together", () => {
    expect(
      readCssRules(".a, .b { & .c { color: red } }").map(
        (rule) => rule.selector
      )
    ).toEqual([".a, .b", ":is(.a, .b) .c"])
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
