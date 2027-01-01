/*
 * The hall on the landing page's share card: a speaker on stage and rows of
 * people in front of it, as shapes against the light of the screen.
 */

/* People from behind. A head is about 100 wide, and the chin is at 0. */
const shoulders =
  "M-34 -10 C-34 24 -40 34 -66 44 C-118 62 -140 84 -148 150 L148 150 C140 84 118 62 66 44 C40 34 34 24 34 -10 Z"
const ears =
  "M-50 -62 C-62 -66 -62 -36 -46 -34 Z M50 -62 C62 -66 62 -36 46 -34 Z"

/* Short hair comes up more often than the rest. */
const heads = [
  `M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z ${ears}`,
  `M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z ${ears}`,
  "M0 -140 C44 -142 64 -108 64 -66 C64 -30 70 -4 58 14 C40 26 -40 26 -58 14 C-70 -4 -64 -30 -64 -66 C-64 -108 -44 -142 0 -140 Z",
  "M0 -150 C18 -160 40 -150 46 -136 C64 -130 74 -110 68 -94 C80 -78 74 -54 62 -46 C60 -26 46 -14 34 -8 C14 8 -14 8 -34 -8 C-46 -14 -60 -26 -62 -46 C-74 -54 -80 -78 -68 -94 C-74 -110 -64 -130 -46 -136 C-40 -150 -18 -160 0 -150 Z",
  `M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z ${ears}`,
  `M0 -130 C36 -132 53 -104 51 -68 C49 -28 30 4 0 6 C-30 4 -49 -28 -51 -68 C-53 -104 -36 -132 0 -130 Z M0 -180 C24 -180 32 -160 28 -144 C22 -126 -22 -126 -28 -144 C-32 -160 -24 -180 0 -180 Z ${ears}`,
  "M0 -138 C42 -140 60 -108 60 -66 C60 -20 72 30 66 74 C40 90 -40 90 -66 74 C-72 30 -60 -20 -60 -66 C-60 -108 -42 -140 0 -138 Z",
  `M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z ${ears}`,
]

/* The speaker, 100 high with the feet at 0: one hand open towards the slide, the
 * other in a pocket. */
const speaker =
  "M-1.5 -100 C3.6 -100.6 6.6 -96.8 6 -92.2 C5.7 -89.4 4.4 -87 2.9 -85.8 L3.2 -83 C6 -81.6 10.4 -81 12 -78.4 C13.6 -75.6 15.2 -68 16 -62.6 C16.4 -60 15.6 -58.4 14.2 -56.6 L9.4 -50.6 L9.9 -45 C10.6 -36 10.2 -27 9.6 -19 L9.2 -4.4 C11.6 -3.2 14.4 -2.2 14.6 -0.4 L14.4 0 L3.4 0 L3.6 -5 C3.4 -14 3 -22 2.4 -28 L0.6 -40 L-1.8 -27 C-3.4 -19 -4.8 -12 -5.4 -4.8 L-5.6 0 L-15.6 0 C-15.8 -2 -12.6 -3 -10.8 -4.6 C-10.8 -14 -10.2 -24 -9.2 -33 C-8.8 -38 -8.6 -43 -8.4 -48 L-8 -66 L-11.4 -63.4 C-13 -62.2 -14.6 -62.4 -16.2 -63.4 L-27.2 -70 C-29.6 -70.2 -32.2 -71 -33.6 -72.6 C-34 -73.6 -33 -74 -32 -73.6 L-31.4 -76 C-30.8 -77 -29.8 -76.4 -29.6 -75.4 L-28.6 -73 L-25.4 -72.4 L-14.2 -68.8 L-8.6 -77.8 C-7 -80.8 -4.4 -81.8 -2.4 -83 L-2.2 -85.6 C-5 -87 -6.6 -89.6 -7 -92.4 C-7.6 -96.8 -5.4 -99.8 -1.5 -100 Z"

const rowCount = 3

/* From the row at the stage to the nearest one: the height of the chins, the
 * size of the people, and the color, which loses the light of the screen. */
const chins = { far: 551, near: 650 }
const sizes = { far: 0.18, near: 0.46 }
const colors = { far: [122, 54, 18], near: [11, 12, 15] }

/* The distance between two people, for a size of 1. */
const seatWidth = 205

/* The same numbers on every run, so the card only changes with its source. */
function createRandom() {
  let state = 7

  return () => {
    state = (state * 16_807) % 2_147_483_647

    return state / 2_147_483_647
  }
}

function drawRow(row: number, width: number, random: () => number) {
  const near = row / (rowCount - 1)
  const size = sizes.far * (sizes.near / sizes.far) ** near
  const chin = chins.far + (chins.near - chins.far) * near ** 1.35
  const seat = size * seatWidth
  const color = colors.far.map((value, channel) =>
    Math.round(value + (colors.near[channel] - value) * near ** 0.7)
  )
  const people: string[] = []

  for (
    let x = -seat * random();
    x < width + seat;
    x += seat * (0.86 + random() * 0.3)
  ) {
    const y = chin + (random() - 0.5) * size * 46
    const scale = size * (0.93 + random() * 0.14)
    const head = heads[Math.floor(random() * heads.length)]
    const turn = (random() - 0.5) * 9

    people.push(
      `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${turn})"><path d="${shoulders}"/><path d="${head}"/></g>`
    )
  }

  return `<g fill="rgb(${color.join(" ")})">${people.join("")}</g>`
}

interface Hall {
  height: number
  /* Where the screen ends and the stage begins. */
  stage: number
  width: number
}

export function drawHall({ height, stage, width }: Hall) {
  const random = createRandom()
  const rows = Array.from({ length: rowCount }, (_, row) =>
    drawRow(row, width, random)
  )
  const floor = `y="${stage}" width="${width}" height="${height - stage}"`

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="shade">
      <stop offset="0.05" stop-color="#0b0c0f" stop-opacity="0.7"/>
      <stop offset="0.5" stop-color="#0b0c0f" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect ${floor} fill="#c4601f"/>
  <path d="${speaker}" fill="#0b0c0f" transform="translate(${width * 0.8} ${stage}) scale(1.3)"/>
  ${rows.join("")}
  <rect ${floor} fill="url(#shade)"/>
</svg>`
}
