/*
 * The files of the slides. The page asks for the first ones while the scene's
 * own code is still on its way, so this module stays small and apart from it.
 */

const started = new Map<string, Promise<Blob>>()

async function download(source: string) {
  /* The code of the scene goes first. */
  const response = await fetch(source, { priority: "low" })

  if (!response.ok) {
    throw new Error(`The slide ${source} did not load.`)
  }

  return response.blob()
}

/* The boards that matter in the first picture show the first slide and the last
 * two. */
export function openingSlides(count: number) {
  return [0, count - 1, count - 2]
}

export function startOpeningSlides(sources: readonly string[]) {
  for (const index of openingSlides(sources.length)) {
    const source = sources[index]
    const file = started.get(source) ?? download(source)

    /* The scene reports an error when it takes the file. */
    file.catch(() => undefined)
    started.set(source, file)
  }
}

/* A file that was started before, or a new download. */
export function takeSlide(source: string) {
  const file = started.get(source) ?? download(source)

  started.delete(source)

  return file
}
