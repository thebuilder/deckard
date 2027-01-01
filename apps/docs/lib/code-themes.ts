/*
 * The syntax colors, for the docs pages and the landing page. They come from
 * the landing page's iris: teal, copper, green, and blue. theme.css paints the
 * panel under them from --blume-code-background, so keep the two backgrounds
 * here level with it.
 */
interface SyntaxColors {
  comment: string
  component: string
  constant: string
  foreground: string
  keyword: string
  punctuation: string
  string: string
  type: string
}

function codeTheme(
  name: string,
  type: "dark" | "light",
  background: string,
  colors: SyntaxColors
) {
  return {
    bg: background,
    colors: {
      "editor.background": background,
      "editor.foreground": colors.foreground,
    },
    fg: colors.foreground,
    name,
    settings: [
      { settings: { background, foreground: colors.foreground } },
      {
        scope: [
          "punctuation",
          "meta.brace",
          "keyword.operator.type.annotation",
          "keyword.operator.optional",
        ],
        settings: { foreground: colors.punctuation },
      },
      {
        scope: ["meta.template.expression"],
        settings: { foreground: colors.foreground },
      },
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: colors.comment },
      },
      {
        scope: [
          "keyword",
          "storage",
          "variable.language",
          "punctuation.definition.keyword",
        ],
        settings: { foreground: colors.keyword },
      },
      {
        scope: ["string", "punctuation.definition.string", "markup.inline.raw"],
        settings: { foreground: colors.string },
      },
      {
        scope: [
          "constant",
          "constant.numeric",
          "constant.other.option",
          "keyword.other.unit",
          "support.constant",
          "punctuation.definition.constant",
        ],
        settings: { foreground: colors.constant },
      },
      {
        scope: [
          "entity.name.function",
          "entity.name.tag",
          "support.class.component",
          "support.function",
        ],
        settings: { foreground: colors.component },
      },
      {
        // The grammar reads a key before a parenthesis as a method name.
        scope: ["meta.object-literal.key entity.name.function"],
        settings: { foreground: colors.foreground },
      },
      {
        scope: [
          "entity.name.type",
          "entity.other.attribute-name",
          "entity.other.inherited-class",
          "support.type",
          "variable.css",
          "variable.argument.css",
          "entity.other.attribute-name punctuation.definition.entity",
        ],
        settings: { foreground: colors.type },
      },
    ],
    type,
  }
}

export const codeThemes = {
  dark: codeTheme("deckard-dark", "dark", "#131c21", {
    comment: "#8799a2",
    component: "#8fdba6",
    constant: "#f0cf72",
    foreground: "#eaf1f3",
    keyword: "#4fd6ea",
    punctuation: "#a3b4bc",
    string: "#f4b184",
    type: "#a9c1ff",
  }),
  light: codeTheme("deckard-light", "light", "#f3f6f7", {
    comment: "#5c6d76",
    component: "#14693a",
    constant: "#7a5600",
    foreground: "#101a1f",
    keyword: "#006a80",
    punctuation: "#4a5b64",
    string: "#9a4511",
    type: "#3450b0",
  }),
}
