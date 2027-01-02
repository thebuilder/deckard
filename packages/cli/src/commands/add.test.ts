import { describe, expect, it } from "vitest"

import { runAdd } from "./add.ts"

function add(...positionals: string[]) {
  return () => runAdd({ flags: {}, positionals })
}

describe("runAdd", () => {
  it.each([
    [["table"], 'not "table"'],
    [["blocks", "metrics"], "Try: deckard add block metrics"],
    [["block"], "needs a name"],
    [["block", "metrics", "media"], "takes one name, and got metrics, media"],
    [["theme", "noir", "ledger"], "takes one name, and got noir, ledger"],
  ])("refuses `deckard add %j`", (positionals, message) => {
    expect(add(...positionals)).toThrow(message)
  })
})
