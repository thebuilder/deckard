import { customPropertiesOf, readCssRules } from "./css-rules.ts"

const darkPattern = /\bdark\b/u
const backgroundPattern =
  /data-slide-background\s*[~^|*$]?=\s*["']([^"']+)["']/g

interface ThemeCssReport {
  /** Background variant names the stylesheet selects, whatever it paints them with. */
  backgrounds: string[]
  darkOnlyTokens: string[]
  darkTokens: string[]
  hasDarkBlock: boolean
  hasSelector: boolean
  lightTokens: string[]
}

export function mentionsClass(text: string, className: string): boolean {
  return new RegExp(`\\.${className}(?![\\w-])`).test(text)
}

export function inspectThemeCss(
  css: string,
  className: string
): ThemeCssReport {
  const rules = readCssRules(css).filter((rule) =>
    mentionsClass(rule.selector, className)
  )

  const light = new Set<string>()
  const dark = new Set<string>()
  const backgrounds = new Set<string>()

  for (const rule of rules) {
    const target = darkPattern.test(rule.selector) ? dark : light

    for (const property of customPropertiesOf(rule.body).keys()) {
      target.add(property)
    }

    for (const match of rule.selector.matchAll(backgroundPattern)) {
      backgrounds.add(match[1])
    }
  }

  return {
    backgrounds: [...backgrounds].sort(),
    darkOnlyTokens: [...dark].filter((token) => !light.has(token)).sort(),
    darkTokens: [...dark],
    hasDarkBlock: rules.some((rule) => darkPattern.test(rule.selector)),
    hasSelector: rules.length > 0,
    lightTokens: [...light],
  }
}
