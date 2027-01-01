import { readdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

/*
 * Runs after the build, and has the landing page ask for the code of the hero
 * city together with its styles. Without this the browser finds out about the
 * file when the scripts before it have run. Readers who asked for less motion
 * get a still and do not download it.
 */

const dist = path.resolve(import.meta.dirname, "../dist")
const page = path.join(dist, "index.html")

const sceneFile = /^scene\..+\.js$/
const files = await readdir(path.join(dist, "_astro"))
const scenes = files.filter((file) => sceneFile.test(file))
const html = await readFile(page, "utf8")

if (scenes.length !== 1 || !html.includes("</head>")) {
  throw new Error(
    `The landing page needs a head and one scene file to preload, and the build has ${scenes.length} scene files.`
  )
}

const link = `<link rel="modulepreload" href="/_astro/${scenes[0]}" media="(prefers-reduced-motion: no-preference)">`

await writeFile(page, html.replace("</head>", `${link}</head>`))
