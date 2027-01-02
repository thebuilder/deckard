import fs from "node:fs"
import process from "node:process"
import type { Deck, SlideTheme } from "@thebuilder/deckard-core"
import type { Plugin } from "vite"
import { createServer } from "vite"

import { deckDirectory, projectPath, projectRoot } from "../project.ts"
import { deckSourcePath } from "./deck-source.ts"

const serverOnlyStubId = "\0deckard-server-only"
const appAliasPattern = /^@\//u

// server-only throws outside a react-server condition, and the deck imports it to keep the array off the client.
function stubServerOnly(): Plugin {
  return {
    enforce: "pre",
    load(id) {
      return id === serverOnlyStubId ? "export {}" : undefined
    },
    name: "deckard-stub-server-only",
    resolveId(id) {
      return id === "server-only" ? serverOnlyStubId : undefined
    },
  }
}

// Vite sets NODE_ENV to development for this whole process, and a next build
// started afterwards would inherit it and fail.
function restoreNodeEnv(value: string | undefined): void {
  if (value === undefined) {
    Reflect.deleteProperty(process.env, "NODE_ENV")
  } else {
    Reflect.set(process.env, "NODE_ENV", value)
  }
}

// The deck array is TSX with an import.meta.glob, a path alias, and asset imports, so node cannot import it on its own. A throwaway Vite server can, in under a second, without a Next build.
// The two Deckard packages are bundled rather than externalized: their compiled output is written for a bundler, extensionless specifiers and a css import included, which node's own ESM resolver cannot follow.
async function loadModule(id: string): Promise<Record<string, unknown>> {
  const nodeEnv = process.env.NODE_ENV
  const server = await createServer({
    appType: "custom",
    configFile: false,
    logLevel: "silent",
    optimizeDeps: { noDiscovery: true },
    plugins: [stubServerOnly()],
    resolve: {
      alias: [
        {
          find: appAliasPattern,
          replacement: `${projectPath(deckDirectory(projectRoot))}/`,
        },
      ],
    },
    root: projectRoot,
    server: { hmr: false, middlewareMode: true, watch: null },
    ssr: {
      noExternal: [
        "@thebuilder/deckard-core",
        "@thebuilder/deckard-themes",
        "server-only",
      ],
    },
  })

  try {
    return await server.ssrLoadModule(id)
  } finally {
    await server.close()
    restoreNodeEnv(nodeEnv)
  }
}

export async function loadDeck(): Promise<Deck> {
  if (!fs.existsSync(projectPath(deckSourcePath))) {
    throw new Error(
      `No ${deckSourcePath} here. Run this from the deck root, next to package.json.`
    )
  }

  const { deck } = await loadModule(`/${deckSourcePath}`)

  if (!deck) {
    throw new Error(
      `${deckSourcePath} has to export \`deck\` from defineDeck. Nothing named deck came back.`
    )
  }

  return deck as Deck
}

/** A built-in as its package ships it, without what the deck customized. */
export async function loadBuiltInTheme(name: string): Promise<SlideTheme> {
  const { [name]: theme } = await loadModule("@thebuilder/deckard-themes")

  return theme as SlideTheme
}
