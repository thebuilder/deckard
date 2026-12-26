import process from "node:process"

import { themeIds } from "@thebuilder/deckard-themes/ids"
import type { Page } from "playwright"
import {
  booleanFlag,
  listFlag,
  numberFlag,
  parseArgs,
} from "../../../packages/cli/src/args.ts"
import { requestedColorModes } from "../../../packages/cli/src/deck/color-mode.ts"
import type { OverflowFinding } from "../../../packages/cli/src/deck/overflow.ts"
import {
  loadLayout,
  measureSlide,
  overflowLines,
} from "../../../packages/cli/src/deck/overflow.ts"
import type { SlideRoute } from "../../../packages/cli/src/deck/preview.ts"
import {
  previewProfile,
  withCanvasSession,
} from "../../../packages/cli/src/deck/preview.ts"
import { fail, write } from "../../../packages/cli/src/output.ts"
import { exampleOutline, exampleSlideOrder } from "../deck/example-outline.ts"

/*
 * `deckard check-overflow` for every built-in theme, on both of the playground's
 * decks. A deck renders one theme, so the command measures one. The playground
 * takes `?theme=<id>`, which is what makes a sweep possible here.
 */
const args = parseArgs(process.argv.slice(2), {
  booleans: ["dark", "light", "skip-build"],
  lists: ["theme"],
  strings: ["port"],
})

function chosenThemes(): string[] {
  const chosen = listFlag(args, "theme") ?? [...themeIds]
  const unknown = chosen.filter((id) => !themeIds.some((known) => known === id))

  if (unknown.length > 0) {
    throw new Error(
      `No built-in theme ${unknown.join(", ")}. They are: ${themeIds.join(", ")}.`
    )
  }

  return chosen
}

const exampleSlides: SlideRoute[] = exampleSlideOrder.map((key, index) => ({
  href: `/example/${exampleOutline[key].slug}`,
  id: exampleOutline[key].slug,
  number: index + 1,
}))

// The message the docs site drives its embedded decks with. Switching in place
// saves a page load for each theme.
async function showTheme(page: Page, theme: string) {
  await page.evaluate((id) => {
    window.postMessage({ theme: id, type: "deckard:view" }, "*")
  }, theme)
  await page.waitForSelector(`[data-slide-canvas][data-slide-theme="${theme}"]`)
  // Reading a size applies the new stylesheet rules, which is what starts the
  // theme's fonts loading. `ready` before that has nothing to wait for.
  await page.evaluate(async () => {
    document.body.getBoundingClientRect()
    await document.fonts.ready
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    })
  })
}

async function checkThemes() {
  const chosen = chosenThemes()

  await withCanvasSession(
    {
      port: numberFlag(args, "port", 3413),
      profile: previewProfile,
      skipBuild: booleanFlag(args, "skip-build"),
    },
    async ({ eachSlide, slides, themeModes }) => {
      const layout = await loadLayout()
      const modes = requestedColorModes(args, themeModes)
      const routes = [...slides, ...exampleSlides]
      const found: OverflowFinding[] = []

      for (const mode of modes) {
        // biome-ignore lint/performance/noAwaitInLoops: each mode already fills every page the harness opens
        const findings = await eachSlide(routes, mode, async (page, slide) => {
          const measured: OverflowFinding[] = []

          for (const theme of chosen) {
            const href = `${slide.href}?theme=${theme}`

            // biome-ignore lint/performance/noAwaitInLoops: the page shows one theme at a time
            await showTheme(page, theme)
            measured.push(
              ...(await measureSlide(page, { ...slide, href }, mode, layout))
            )
          }

          return measured
        })

        found.push(...findings.flat())
      }

      if (found.length > 0) {
        throw new Error(
          [
            ...overflowLines(found, modes),
            "Fix the theme's stylesheet, or trim the slide if it is over the limit in several themes.",
          ].join("\n")
        )
      }

      write(
        `${routes.length} slides fit in ${chosen.join(", ")}, in ${modes.join(" and ")} mode.`
      )
    }
  )
}

checkThemes().catch(fail)
