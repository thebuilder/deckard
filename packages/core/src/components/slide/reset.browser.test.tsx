import { afterEach, describe, expect, it } from "vitest"

import "../../../styles.css"

function draw(markup: string, scope = "data-slide-canvas") {
  document.body.innerHTML = `<div ${scope}>${markup}</div>`

  const element = document.body.querySelector("[data-test]")

  if (!element) {
    throw new Error("The markup has no [data-test] element")
  }

  return element
}

afterEach(() => {
  document.body.innerHTML = ""
  document.body.removeAttribute("style")
})

describe("the defaults a deck without Tailwind starts from", () => {
  it.each(["img", "video", "p"])(
    "hides a %s with the hidden attribute",
    (tag) => {
      const element = draw(`<${tag} data-test hidden></${tag}>`)

      expect(getComputedStyle(element).display).toBe("none")
    }
  )

  it("draws a rule", () => {
    const style = getComputedStyle(draw("<hr data-test>"))

    expect(style.borderTopWidth).toBe("1px")
    expect(style.borderTopStyle).toBe("solid")
    expect(style.borderBottomWidth).toBe("0px")
  })

  it.each(["::before", "::after"])(
    "counts the border of %s in its size",
    (part) => {
      const element = draw("<p data-test></p>")

      expect(getComputedStyle(element, part).boxSizing).toBe("border-box")
    }
  )

  it("leaves the page in the font and line height the app sets on body", () => {
    document.body.style.cssText = "font-family: Georgia; line-height: 1.8"

    const style = getComputedStyle(
      draw('<p data-test style="font-size: 10px"></p>', "data-deck-page")
    )

    expect(style.fontFamily).toBe("Georgia")
    expect(style.lineHeight).toBe("18px")
  })
})
