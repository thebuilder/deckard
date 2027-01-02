import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import {
  planFonts,
  renameClass,
  renameDocument,
  themeEntry,
  toSource,
} from "./eject.ts"

const themesSource = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../themes/src"
)

function readFont(file: string): string {
  return fs.readFileSync(path.join(themesSource, "fonts", file), "utf8")
}

describe("planFonts", () => {
  it("leaves a theme that self-hosts nothing alone", () => {
    const css = ".my-theme { --slide-font-body: var(--font-sans); }"

    expect(planFonts(css, readFont)).toEqual({ css, files: [] })
  })

  it("repoints the shared directory at the ejected copy", () => {
    expect(planFonts('@import "../fonts/saira.css";', readFont).css).toBe(
      '@import "./fonts/saira.css";'
    )
  })

  it("names the stylesheet, the licence, and the faces of each family", () => {
    const plan = planFonts(
      '@import "../fonts/demo-sans.css";\n@import "../fonts/demo-mono.css";',
      (file) =>
        file === "demo-sans.css"
          ? 'src: url("./demo-sans-latin.woff2"); src: url("./demo-sans-900-latin.woff2");'
          : 'src: url("./demo-mono-latin.woff2");'
    )

    expect(plan.files).toEqual([
      "demo-mono-latin.woff2",
      "demo-mono.OFL.txt",
      "demo-mono.css",
      "demo-sans-900-latin.woff2",
      "demo-sans-latin.woff2",
      "demo-sans.OFL.txt",
      "demo-sans.css",
    ])
  })

  it("plans files that exist for every built-in theme", () => {
    for (const theme of fs
      .readdirSync(themesSource, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== "fonts")
      .map((entry) => entry.name)) {
      const plan = planFonts(
        fs.readFileSync(path.join(themesSource, theme, "theme.css"), "utf8"),
        readFont
      )

      for (const file of plan.files) {
        expect(
          fs.existsSync(path.join(themesSource, "fonts", file)),
          `${theme} names fonts/${file}, which is not in the package`
        ).toBe(true)
      }
    }
  })
})

describe("themeEntry", () => {
  const theme = {
    className: "demo-theme",
    colorModes: ["light" as const],
    defaultColorMode: "light" as const,
    id: "demo",
  }

  it("writes the theme as a literal a person would write", () => {
    expect(themeEntry(theme)).toContain(`export const theme = {
  className: "demo-theme",
  colorModes: ["light"],
  defaultColorMode: "light",
  id: "demo",
} satisfies SlideTheme`)
  })

  it("carries the share card into the copy", () => {
    const palette = {
      accent: "#ff5500",
      background: "#ffffff",
      foreground: "#0a0a0a",
      muted: "#666666",
    }

    expect(
      themeEntry({
        ...theme,
        card: {
          colors: { dark: palette, light: palette },
          font: { family: "Archivo", uppercase: true, weight: 800 },
        },
      })
    ).toContain(`  card: {
    colors: {
      dark: {
        accent: "#ff5500",`)
  })

  it("carries the motion map, so an ejected aurora keeps its field", () => {
    expect(
      themeEntry({ ...theme, motion: { closing: "waves", hero: "aurora" } })
    ).toContain(`  motion: {
    closing: "waves",
    hero: "aurora",
  },`)
  })

  it("writes no card for a theme without one", () => {
    expect(themeEntry(theme)).not.toContain("card:")
  })
})

describe("toSource", () => {
  it("quotes a key only when it is not an identifier", () => {
    expect(toSource({ "data-x": 1, plain: true })).toBe(
      '{\n  "data-x": 1,\n  plain: true,\n}'
    )
  })

  it("writes an empty object and skips undefined values", () => {
    expect(toSource({ gone: undefined })).toBe("{}")
  })
})

describe("renaming an ejected theme", () => {
  it("renames the class and leaves longer names alone", () => {
    expect(
      renameClass(
        ".noir-theme h1, .noir-theme-dark, .my-noir-theme",
        "noir",
        "acme-labs"
      )
    ).toBe(".acme-labs-theme h1, .noir-theme-dark, .my-noir-theme")
  })

  it("heads the document with the new name and says where it came from", () => {
    const document = renameDocument(
      "# Noir theme\n\nScoped to `.noir-theme`.\n",
      "noir",
      "acme-labs"
    )

    expect(document).toContain("# Acme Labs theme\n")
    expect(document).toContain("built-in Noir theme")
    expect(document).toContain("`.acme-labs-theme`")
  })
})
