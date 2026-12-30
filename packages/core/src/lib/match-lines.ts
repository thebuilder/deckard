/**
 * For each line of `after`, the index of the same line in `before`, or -1.
 *
 * Lines that keep their order are matched first, as a diff would, which settles
 * which closing bracket is which. A line that moved past others is matched
 * after that when it appears once on each side.
 */
export function matchLines(before: string[], after: string[]): number[] {
  // length[i][j] is the longest run of lines before[i..] and after[j..] share.
  const length = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0)
  )

  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      length[i][j] =
        before[i] === after[j]
          ? length[i + 1][j + 1] + 1
          : Math.max(length[i + 1][j], length[i][j + 1])
    }
  }

  const matches = new Array<number>(after.length).fill(-1)
  let i = 0
  let j = 0

  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      matches[j] = i
      i += 1
      j += 1
    } else if (length[i + 1][j] >= length[i][j + 1]) {
      i += 1
    } else {
      j += 1
    }
  }

  for (const [index, line] of after.entries()) {
    const from = before.indexOf(line)

    if (
      matches[index] === -1 &&
      from !== -1 &&
      from === before.lastIndexOf(line) &&
      index === after.indexOf(line) &&
      index === after.lastIndexOf(line)
    ) {
      matches[index] = from
    }
  }

  return matches
}
