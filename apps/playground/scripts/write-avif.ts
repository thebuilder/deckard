import { mkdir } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

/* Above this, sharp takes several times as long for a few percent of the size. */
const effort = 3

/* Writes a picture, such as a screenshot, as AVIF. */
export async function writeAvif(
  picture: Buffer,
  output: string,
  quality: number
) {
  await mkdir(path.dirname(output), { recursive: true })
  await sharp(picture).avif({ effort, quality }).toFile(output)
}
