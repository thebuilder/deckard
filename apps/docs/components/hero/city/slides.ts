import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from "three"
import { createContext } from "./canvas.ts"
import type { Triple } from "./math.ts"
import { clamp, range, sum } from "./math.ts"
import { breathe } from "./slices.ts"

/*
 * The slides in a texture array. Each one comes with the average color of its
 * top, middle and bottom third, in linear light, for what it throws on the
 * city, and with a gain that lifts deep slides, as the brightness control of an
 * LED wall does, short of washing out their bright parts.
 */

async function loadBitmap(source: string) {
  const response = await fetch(source)

  if (!response.ok) {
    throw new Error(`The slide ${source} did not load.`)
  }

  return createImageBitmap(await response.blob())
}

function toLinear(byte: number) {
  const value = byte / 255

  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/* One pixel of this many in both directions is measured. */
const sampleStep = 6

function measure(pixels: Uint8ClampedArray, width: number, lift: number) {
  const height = (width * 9) / 16
  const brightest: number[] = []

  const thirds = range(3).map((third): Triple => {
    const total: Triple = [0, 0, 0]
    let count = 0

    for (
      let y = Math.floor((third * height) / 3);
      y < ((third + 1) * height) / 3;
      y += sampleStep
    ) {
      for (let x = sampleStep / 2; x < width; x += sampleStep) {
        const pixel = (y * width + x) * 4
        const red = pixels[pixel]
        const green = pixels[pixel + 1]
        const blue = pixels[pixel + 2]

        total[0] += toLinear(red)
        total[1] += toLinear(green)
        total[2] += toLinear(blue)
        brightest.push(Math.max(red, green, blue))
        count += 1
      }
    }

    return [total[0] / count, total[1] / count, total[2] / count]
  })

  brightest.sort((a, b) => a - b)

  const mean = sum(thirds.flat()) / 9
  const bright = toLinear(brightest[Math.floor(brightest.length * 0.9)])
  const headroom = (lift > 2 ? 0.85 : 1) / bright
  const gain = clamp(Math.min(0.42 / (mean + 0.12), headroom), 0.85, lift)

  return {
    gain,
    thirds: thirds.map(
      ([red, green, blue]): Triple => [red * gain, green * gain, blue * gain]
    ),
  }
}

export interface Slide {
  gain: number
  isReady: boolean
  /* Top, middle and bottom, with the gain applied. */
  thirds: Triple[]
}

export function createSlides(
  sources: readonly string[],
  width: number,
  lift: number
) {
  const height = (width * 9) / 16
  const size = width * height * 4
  const data = new Uint8Array(size * sources.length)
  const context = createContext(width, height)
  const texture = new DataArrayTexture(data, width, height, sources.length)
  const slides = sources.map(
    (): Slide => ({
      gain: 1,
      isReady: false,
      thirds: range(3).map(() => [0, 0, 0]),
    })
  )

  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 16
  texture.colorSpace = SRGBColorSpace

  /* Starts the downloads, so that other work can go on meanwhile. */
  const fetchSlides = (indices: readonly number[]) =>
    indices.map((index) => ({ bitmap: loadBitmap(sources[index]), index }))

  /* Sends slides to the graphics card in one go. */
  const fill = async (loading: ReturnType<typeof fetchSlides>) => {
    for (const { bitmap, index } of loading) {
      // biome-ignore lint/performance/noAwaitInLoops: all of them load at once and share one canvas
      const image = await bitmap

      await breathe()
      context.drawImage(image, 0, 0, width, height)
      image.close()

      const pixels = context.getImageData(0, 0, width, height).data

      data.set(pixels, size * index)
      Object.assign(slides[index], measure(pixels, width, lift))
    }

    for (const { index } of loading) {
      slides[index].isReady = true
      texture.addLayerUpdate(index)
    }

    if (slides.every(({ isReady }) => isReady)) {
      texture.onUpdate = () => {
        texture.image.data = null
      }
    }

    texture.needsUpdate = true
  }

  return { fetch: fetchSlides, fill, slides, texture }
}
