import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { CodeBlock } from "./code-block"

const code = `function a<T>() {
  return "&"
}

`

async function text(props: Parameters<typeof CodeBlock>[0]) {
  const html = renderToStaticMarkup(await CodeBlock(props))

  return html
    .replace(/<[^>]+>/gu, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x26;", "&")
    .replaceAll("&#x3C;", "<")
    .replaceAll("&amp;", "&")
    .replaceAll("\n", "")
}

describe("CodeBlock", () => {
  it("shows the same code with an id as without one", async () => {
    const plain = await text({ code })

    expect(plain).toBe(code.replaceAll("\n", ""))
    expect(await text({ code, id: "a" })).toBe(plain)
    expect(await text({ code, id: "a", maxHeight: 300 })).toBe(plain)
  })

  it("shows the code without colors in a language shiki does not know", async () => {
    const error = vi.spyOn(console, "error").mockReturnValue()

    try {
      const options = { code, language: "nonsense" }

      expect(await text({ ...options, id: "a" })).toBe(await text(options))
      expect(error).toHaveBeenCalledTimes(2)
    } finally {
      error.mockRestore()
    }
  })
})
