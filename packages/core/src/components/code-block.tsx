import type { BundledLanguage, ThemedToken } from "shiki"
import { codeToHtml, codeToTokens } from "shiki"
import type { CodeLine } from "./moving-code"
import { MovingCode, MovingCodeLines } from "./moving-code"
import { SlideScrollArea } from "./slide-scroll-area"

interface CodeBlockProps {
  code: string
  /**
   * The same on two slides, to move from one version of the code to the next:
   * the lines both show travel to their new place. Unique on its slide.
   */
  id?: string
  language?: string
  maxHeight?: number
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function highlightOptions(language: string) {
  return {
    defaultColor: "light-dark()",
    lang: language,
    rootStyle: false,
    themes: {
      dark: "github-dark",
      // github-light sets keywords below 4.5:1 on a tinted sheet.
      light: "github-light-high-contrast",
    },
  } as const
}

async function highlight(code: string, language: string) {
  try {
    return await codeToHtml(code, highlightOptions(language))
  } catch (error) {
    console.error("Shiki highlighting error:", error)
    return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`
  }
}

const leadingSpace = /^\s*/u
const lineBreak = /\r?\n/u

function toCodeLine(text: string, tokens: ThemedToken[]): CodeLine {
  const [indent] = leadingSpace.exec(text) ?? [""]
  let skipped = indent.length
  let html = ""

  for (const { content, htmlStyle } of tokens) {
    const shown = content.slice(skipped)
    const style = Object.entries(htmlStyle ?? {})
      .map(([property, value]) => `${property}:${value}`)
      .join(";")

    skipped = Math.max(0, skipped - content.length)

    if (shown) {
      html += `<span style="${escapeHtml(style)}">${escapeHtml(shown)}</span>`
    }
  }

  return { html, indent, text: text.trim() }
}

async function highlightLines(code: string, language: string) {
  const lines = code.split(lineBreak)

  try {
    const { tokens } = await codeToTokens(code, {
      ...highlightOptions(language),
      lang: language as BundledLanguage,
    })

    return lines.map((line, index) => toCodeLine(line, tokens[index] ?? []))
  } catch (error) {
    console.error("Shiki highlighting error:", error)
    return lines.map((line) => toCodeLine(line, [{ content: line, offset: 0 }]))
  }
}

function CodeScrollArea({
  children,
  maxHeight,
}: {
  children: React.ReactNode
  maxHeight?: number
}) {
  return maxHeight ? (
    <SlideScrollArea label="Code sample" maxHeight={maxHeight}>
      {children}
    </SlideScrollArea>
  ) : (
    children
  )
}

export async function CodeBlock({
  code,
  id,
  language = "typescript",
  maxHeight,
}: CodeBlockProps) {
  // A line that is scrolled out of sight has nowhere on the slide to travel to,
  // so a block that scrolls moves as one piece.
  const lines =
    id && !maxHeight ? await highlightLines(code, language) : undefined

  const highlighted =
    id && lines ? (
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a line that overflows scrolls, and the keyboard has to reach it
      <pre className="shiki" tabIndex={0}>
        <code>
          <MovingCodeLines id={id} lines={lines} />
        </code>
      </pre>
    ) : (
      <div
        // biome-ignore lint/security/noDangerouslySetInnerHtml: shiki renders highlighted markup from deck-authored source on the server
        dangerouslySetInnerHTML={{ __html: await highlight(code, language) }}
      />
    )

  const surface = <div aria-hidden data-slide-code-surface="" />
  const text = (
    <div data-slide-code-text="">
      <CodeScrollArea maxHeight={maxHeight}>{highlighted}</CodeScrollArea>
    </div>
  )

  return (
    <div data-slide-code="" data-slide-surface="">
      {id ? (
        <MovingCode id={id} surface={surface}>
          {text}
        </MovingCode>
      ) : (
        <>
          {surface}
          {text}
        </>
      )}
    </div>
  )
}
