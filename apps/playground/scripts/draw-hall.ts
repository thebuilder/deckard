/*
 * The hall on the landing page's share card: a speaker on stage, and an audience
 * in the light of the screen.
 */

/* People from behind. A head is about 100 wide, and the chin is at 0. */
const shoulders =
  "M-46 30 C-60 42 -66 44 -84 50 C-124 64 -142 86 -148 150 L148 150 C142 86 124 64 84 50 C66 44 60 42 46 30 C30 46 -30 46 -46 30 Z"
const neck =
  "M-32 -20 L-34 20 C-36 30 -40 34 -46 36 C-26 54 26 54 46 36 C40 34 36 30 34 20 L32 -20 Z"
const ears =
  "M-50 -62 C-62 -66 -62 -36 -46 -34 Z M50 -62 C62 -66 62 -36 46 -34 Z"

/* Short hair comes up more often than the rest. */
const heads = [
  "M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z",
  "M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z",
  "M0 -140 C44 -142 64 -108 64 -66 C64 -30 70 -4 58 14 C40 26 -40 26 -58 14 C-70 -4 -64 -30 -64 -66 C-64 -108 -44 -142 0 -140 Z",
  "M0 -150 C18 -160 40 -150 46 -136 C64 -130 74 -110 68 -94 C80 -78 74 -54 62 -46 C60 -26 46 -14 34 -8 C14 8 -14 8 -34 -8 C-46 -14 -60 -26 -62 -46 C-74 -54 -80 -78 -68 -94 C-74 -110 -64 -130 -46 -136 C-40 -150 -18 -160 0 -150 Z",
  "M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z",
  "M0 -130 C36 -132 53 -104 51 -68 C49 -28 30 4 0 6 C-30 4 -49 -28 -51 -68 C-53 -104 -36 -132 0 -130 Z M0 -180 C24 -180 32 -160 28 -144 C22 -126 -22 -126 -28 -144 C-32 -160 -24 -180 0 -180 Z",
  "M0 -138 C42 -140 60 -108 60 -66 C60 -20 72 30 66 74 C40 90 -40 90 -66 74 C-72 30 -60 -20 -60 -66 C-60 -108 -42 -140 0 -138 Z",
  "M0 -136 C36 -138 54 -108 51 -70 C50 -30 30 4 0 6 C-30 4 -50 -30 -51 -70 C-54 -108 -36 -138 0 -136 Z",
]

/* The speaker, 100 high with the feet at 0: one hand open towards the slide, the
 * other in a pocket. */
const speaker =
  "M-1.5 -100 C3.6 -100.6 6.6 -96.8 6 -92.2 C5.7 -89.4 4.4 -87 2.9 -85.8 L3.2 -83 C6 -81.6 10.4 -81 12 -78.4 C13.6 -75.6 15.2 -68 16 -62.6 C16.4 -60 15.6 -58.4 14.2 -56.6 L9.4 -50.6 L9.9 -45 C10.6 -36 10.2 -27 9.6 -19 L9.2 -4.4 C11.6 -3.2 14.4 -2.2 14.6 -0.4 L14.4 0 L3.4 0 L3.6 -5 C3.4 -14 3 -22 2.4 -28 L0.6 -40 L-1.8 -27 C-3.4 -19 -4.8 -12 -5.4 -4.8 L-5.6 0 L-15.6 0 C-15.8 -2 -12.6 -3 -10.8 -4.6 C-10.8 -14 -10.2 -24 -9.2 -33 C-8.8 -38 -8.6 -43 -8.4 -48 L-8 -66 L-11.4 -63.4 C-13 -62.2 -14.6 -62.4 -16.2 -63.4 L-27.2 -70 C-29.6 -70.2 -32.2 -71 -33.6 -72.6 C-34 -73.6 -33 -74 -32 -73.6 L-31.4 -76 C-30.8 -77 -29.8 -76.4 -29.6 -75.4 L-28.6 -73 L-25.4 -72.4 L-14.2 -68.8 L-8.6 -77.8 C-7 -80.8 -4.4 -81.8 -2.4 -83 L-2.2 -85.6 C-5 -87 -6.6 -89.6 -7 -92.4 C-7.6 -96.8 -5.4 -99.8 -1.5 -100 Z"

/* From the row at the stage to the nearest one: the height of the chins, the
 * size of the people, and how much of the dark of the hall lies over them. */
const rows = [
  { chin: 548, shade: 0.5, size: 0.19 },
  { chin: 588, shade: 0.3, size: 0.29 },
  { chin: 640, shade: 0.1, size: 0.44 },
]

const hallColor = [11, 30, 38]

/* The colors of the site, and hair and skin. */
const shirts = [
  [245, 249, 250],
  [255, 200, 70],
  [34, 211, 238],
  [126, 224, 160],
  [255, 107, 92],
  [58, 120, 142],
]
const hair = [
  [24, 27, 32],
  [58, 38, 32],
  [122, 66, 38],
  [214, 160, 92],
  [92, 104, 112],
]
const skin = [
  [255, 214, 186],
  [226, 168, 128],
  [168, 110, 76],
  [104, 66, 48],
]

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

/* One in this many holds up a phone. */
const phoneEvery = 16

type Row = (typeof rows)[number]

function drawRow(
  { chin, shade, size }: Row,
  width: number,
  random: () => number
) {
  const seat = size * seatWidth
  const people: string[] = []
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)]
  const paint = (colors: number[][]) => {
    const color = pick(colors).map((value, channel) =>
      Math.round(value + (hallColor[channel] - value) * shade)
    )

    return `rgb(${color.join(" ")})`
  }

  for (
    let x = -seat * random();
    x < width + seat;
    x += seat * (0.86 + random() * 0.3)
  ) {
    const y = chin + (random() - 0.5) * size * 46
    const scale = size * (0.93 + random() * 0.14)
    const turn = (random() - 0.5) * 9
    const shirt = paint(shirts)
    const body = paint(skin)
    const hasPhone = people.length % phoneEvery === 7
    const phone = hasPhone
      ? `<path d="M100 96 L122 -30" stroke="${shirt}" stroke-width="48"/><path d="M122 -50 L124 -128" stroke="${body}" stroke-width="34"/><rect x="46" y="-214" width="156" height="90" rx="12" fill="#0b0c0f"/><rect x="54" y="-206" width="140" height="74" rx="5" fill="#8beefb"/>`
      : ""

    people.push(
      `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${turn})"><g stroke-linecap="round">${phone}</g><path d="${neck} ${ears}" fill="${body}"/><path d="${shoulders}" fill="${shirt}"/><path d="${pick(heads)}" fill="${paint(hair)}"/></g>`
    )
  }

  return people.join("")
}

interface Hall {
  height: number
  /* Where the screen ends and the stage begins. */
  stage: number
  width: number
}

export function drawHall({ height, stage, width }: Hall) {
  const random = createRandom()
  const audience = rows.map((row) => drawRow(row, width, random))

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect y="${stage}" width="${width}" height="${height - stage}" fill="rgb(${hallColor.join(" ")})"/>
  <g transform="translate(${width * 0.8} ${stage}) scale(1.35)">
    <clipPath id="speaker"><path d="${speaker}"/></clipPath>
    <g clip-path="url(#speaker)">
      <path d="M-40 -110 H20 V0 H-40 Z" fill="#a86e4c"/>
      <path d="M-27 -60 V-74 L-12 -79 L-3 -83.5 L4 -83.5 L20 -80 V-46 H-12 V-60 Z" fill="#f5f9fa"/>
      <path d="M-20 -48 H20 V-4 H-20 Z" fill="#12303b"/>
      <path d="M-20 -4.5 H20 V0 H-20 Z" fill="#ff6b5c"/>
      <path d="M-10 -102 H10 V-90 L5 -91 L3 -95.5 L-7 -95 L-10 -93 Z" fill="#181b20"/>
    </g>
  </g>
  ${audience.join("")}
</svg>`
}
