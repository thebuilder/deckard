interface Disposable {
  dispose: () => void
}

/* Holds on to something that has to be freed when the scene ends. */
export type Keep = <T extends Disposable>(item: T) => T

export function createTrash() {
  const items: Disposable[] = []
  const keep: Keep = (item) => {
    items.push(item)

    return item
  }

  return {
    empty() {
      for (const item of items) {
        item.dispose()
      }
    },
    keep,
  }
}
