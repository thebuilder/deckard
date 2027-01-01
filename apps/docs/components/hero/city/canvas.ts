/* A canvas that is only drawn to and read from. */
export function createContext(width: number, height: number) {
  const canvas = document.createElement("canvas")

  canvas.width = width
  canvas.height = height

  const context = canvas.getContext("2d", { willReadFrequently: true })

  if (!context) {
    throw new Error("The browser has no 2D canvas.")
  }

  context.imageSmoothingQuality = "high"

  return context
}
