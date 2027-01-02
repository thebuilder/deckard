import { describe, expect, it } from "vitest"

import type { BlockFile } from "./add-blocks.ts"
import { planBlocks } from "./add-blocks.ts"

const shipped: BlockFile[] = [
  { name: "index.ts", source: 'export * from "./media"' },
  {
    name: "media.tsx",
    source: 'import { Title } from "@/app/slides/blocks/typography"',
  },
  { name: "metrics.tsx", source: "metrics\n" },
  { name: "typography.tsx", source: "typography" },
]

function plan(
  installed: Record<string, string>,
  { overwrite = false, wanted }: { overwrite?: boolean; wanted?: string } = {}
) {
  const { kept, unchanged, written } = planBlocks({
    overwrite,
    read: (name) => installed[name] ?? null,
    shipped,
    wanted,
  })

  return { kept, unchanged, written: written.map((file) => file.name) }
}

describe("planBlocks", () => {
  it("writes every block and the barrel into an app with none", () => {
    expect(plan({}).written).toEqual(shipped.map((file) => file.name))
  })

  it("brings the block that the one asked for imports", () => {
    expect(plan({}, { wanted: "media.tsx" }).written).toEqual([
      "media.tsx",
      "typography.tsx",
    ])
  })

  it("keeps a block the deck has edited", () => {
    expect(plan({ "metrics.tsx": "mine" }, { wanted: "metrics.tsx" })).toEqual({
      kept: ["metrics.tsx"],
      unchanged: [],
      written: [],
    })
  })

  it("overwrites the block asked for, and not the one it imports", () => {
    expect(
      plan(
        { "media.tsx": "mine", "typography.tsx": "mine" },
        { overwrite: true, wanted: "media.tsx" }
      )
    ).toEqual({
      kept: ["typography.tsx"],
      unchanged: [],
      written: ["media.tsx"],
    })
  })

  it("leaves a block that already matches alone", () => {
    expect(
      plan({ "metrics.tsx": "metrics\n" }, { wanted: "metrics.tsx" }).unchanged
    ).toEqual(["metrics.tsx"])
  })

  it("reads Windows line endings as the same block", () => {
    expect(
      plan({ "metrics.tsx": "metrics\r\n" }, { wanted: "metrics.tsx" })
        .unchanged
    ).toEqual(["metrics.tsx"])
  })
})
