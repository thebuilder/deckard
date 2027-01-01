/*
 * The night street on the landing page's share card. Everything but the screen
 * is a shape against its light: towers, a speaker on the ledge of the screen,
 * and a few people who stopped to watch.
 */

const ink = "#05080b"
const amber = "#ffb077"
const cyan = "#22d3ee"
const red = "#ff5a4d"
const windowColors = ["#ffb35c", "#ffd9a0", "#63e6f5"]

/* 100 high with the feet at 0: one hand open towards the slide, the other in a
 * pocket. */
const speaker =
  "M-1.5 -100 C3.6 -100.6 6.6 -96.8 6 -92.2 C5.7 -89.4 4.4 -87 2.9 -85.8 L3.2 -83 C6 -81.6 10.4 -81 12 -78.4 C13.6 -75.6 15.2 -68 16 -62.6 C16.4 -60 15.6 -58.4 14.2 -56.6 L9.4 -50.6 L9.9 -45 C10.6 -36 10.2 -27 9.6 -19 L9.2 -4.4 C11.6 -3.2 14.4 -2.2 14.6 -0.4 L14.4 0 L3.4 0 L3.6 -5 C3.4 -14 3 -22 2.4 -28 L0.6 -40 L-1.8 -27 C-3.4 -19 -4.8 -12 -5.4 -4.8 L-5.6 0 L-15.6 0 C-15.8 -2 -12.6 -3 -10.8 -4.6 C-10.8 -14 -10.2 -24 -9.2 -33 C-8.8 -38 -8.6 -43 -8.4 -48 L-8 -66 L-11.4 -63.4 C-13 -62.2 -14.6 -62.4 -16.2 -63.4 L-27.2 -70 C-29.6 -70.2 -32.2 -71 -33.6 -72.6 C-34 -73.6 -33 -74 -32 -73.6 L-31.4 -76 C-30.8 -77 -29.8 -76.4 -29.6 -75.4 L-28.6 -73 L-25.4 -72.4 L-14.2 -68.8 L-8.6 -77.8 C-7 -80.8 -4.4 -81.8 -2.4 -83 L-2.2 -85.6 C-5 -87 -6.6 -89.6 -7 -92.4 C-7.6 -96.8 -5.4 -99.8 -1.5 -100 Z"

/* A person from behind, with the top of the head near 0. */
const person =
  "M-20 24 C-20 -2 20 -2 20 24 C21 39 15 47 10 52 L12 60 C36 64 47 73 51 97 L62 232 L37 240 L34 350 L41 358 L9 358 L1 250 L-9 358 L-41 358 L-34 350 L-37 240 L-62 232 L-51 97 C-47 73 -36 64 -12 60 L-10 52 C-15 47 -21 39 -20 24 Z"
const dome = "M-100 0 C-94 -52 -54 -82 -3 -86 L3 -86 C54 -82 94 -52 100 0"
const umbrella = `${dome} Q83 -13 66 1 Q50 -13 33 2 Q16 -12 0 3 Q-16 -12 -33 2 Q-50 -13 -66 1 Q-83 -13 -100 0 Z`

/* The top of the head, and the size. The far ones stand in the haze. */
const people = [
  { color: "#1c110c", size: 0.2, x: 470, y: 530 },
  { color: "#1c110c", size: 0.2, x: 506, y: 532 },
  { color: "#1c110c", size: 0.21, umbrella: "plain", x: 716, y: 534 },
  { color: "#1c110c", size: 0.2, x: 1010, y: 531 },
  { color: ink, size: 0.4, umbrella: "lit", x: 232, y: 552 },
  { color: ink, size: 0.38, x: 352, y: 562 },
  { color: ink, size: 0.42, x: 600, y: 556 },
  { color: ink, size: 0.4, umbrella: "plain", x: 912, y: 556 },
]

/* Left, width, and top. */
const farTowers = [
  [58, 60, 150],
  [1082, 62, 110],
]
const nearTowers = [
  [-20, 84, -10],
  [40, 46, 236],
  [1114, 46, 262],
  [1140, 80, -10],
]

/* The same numbers on every run, so the card only changes with its source. */
function createRandom() {
  let state = 11

  return () => {
    state = (state * 16_807) % 2_147_483_647

    return state / 2_147_483_647
  }
}

type Random = () => number

function drawTower([x, width, top]: number[], color: string, random: Random) {
  const windows: string[] = []

  for (let y = top + 14; y < 500; y += 11) {
    for (let left = x + 7; left < x + width - 7; left += 9) {
      if (random() < 0.15) {
        const fill = windowColors[Math.floor(random() * windowColors.length)]

        windows.push(
          `<rect x="${left}" y="${y}" width="4" height="5" fill="${fill}" opacity="${0.35 + random() * 0.6}"/>`
        )
      }
    }
  }

  return `<rect x="${x}" y="${top}" width="${width}" height="640" fill="${color}"/>${windows.join("")}`
}

function drawSign(x: number, y: number, color: string, bars: number[]) {
  const shapes = bars.map(
    (width, index) =>
      `<rect x="${x + 6}" y="${y + 9 + index * 21}" width="${width}" height="12" fill="${color}"/>`
  )

  return `<g filter="url(#neon)"><rect x="${x}" y="${y}" width="34" height="${bars.length * 21 + 9}" fill="none" stroke="${color}" stroke-width="2.5"/>${shapes.join("")}</g>`
}

function drawPerson({
  color,
  size,
  umbrella: kind,
  x,
  y,
}: (typeof people)[number]) {
  const place = `transform="translate(${x} ${y}) scale(${size})"`
  const rim = `fill="none" stroke="${amber}" stroke-width="${1.3 / size}"`

  if (!kind) {
    return `<g ${place}><path d="${person}" fill="${color}"/></g>`
  }

  const handle =
    kind === "lit"
      ? `<rect x="33" y="4" width="10" height="110" fill="${cyan}" filter="url(#neon)"/><rect x="36" y="6" width="4" height="106" fill="#eafdff"/>`
      : `<path d="M38 112 V4" stroke="${color}" stroke-width="5"/>`

  return `<g ${place}><path d="${person}" fill="${color}"/><g transform="rotate(5 38 100)">${handle}<path d="${umbrella}" transform="translate(22 2)" fill="${color}"/><path d="${dome}" transform="translate(22 2)" ${rim} opacity="0.8"/></g></g>`
}

function drawRain(width: number, height: number, random: Random) {
  return Array.from({ length: 130 }, () => {
    const length = 14 + random() * 34

    return `<path d="M${random() * (width + 60)} ${random() * height} l${-length * 0.16} ${length}" stroke="#dff6fb" stroke-width="${0.6 + random() * 0.7}" opacity="${0.08 + random() * 0.22}"/>`
  }).join("")
}

interface Street {
  height: number
  /* The screen, down to the ledge that the speaker stands on. */
  screen: { height: number; left: number; top: number; width: number }
  width: number
}

/* What is behind the screen, and what is in front of it. */
export function drawStreet({ height, screen, width }: Street) {
  const random = createRandom()
  const svg = (content: string) =>
    `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`
  const ledge = screen.top + screen.height
  const right = screen.left + screen.width
  const posts = Array.from(
    { length: Math.floor(screen.width / 40) + 1 },
    (_, index) =>
      `<rect x="${screen.left + index * 40}" y="${ledge - 14}" width="2" height="14"/>`
  )

  const towers = [
    ...farTowers.map((tower) => drawTower(tower, "#0c2c37", random)),
    ...nearTowers.map((tower) => drawTower(tower, "#050c10", random)),
  ]
  const behind = svg(`<defs>
    <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#06222b"/><stop offset="1" stop-color="#1b5563"/></linearGradient>
    <radialGradient id="glow"><stop offset="0.55" stop-color="#ff8a3d" stop-opacity="0.75"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#sky)"/>
  <ellipse cx="${width / 2 + 120}" cy="${ledge / 2}" rx="${width * 0.62}" ry="${height * 0.72}" fill="url(#glow)"/>
  ${towers.join("")}`)

  const front = svg(`<defs>
    <filter id="neon" x="-400%" y="-50%" width="900%" height="200%"><feGaussianBlur result="blur" stdDeviation="5"/><feMerge><feMergeNode in="blur"/><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="34 4"/></filter>
    <linearGradient id="road" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a34e1f"/><stop offset="1" stop-color="#2a130b"/></linearGradient>
  </defs>
  ${drawSign(14, 142, cyan, [22, 12, 22, 14, 22, 10])}
  ${drawSign(1152, 88, red, [22, 14, 22, 12, 22, 16, 10])}
  <rect y="${ledge}" width="${width}" height="${height - ledge}" fill="#0a1014"/>
  <path d="M${screen.left + screen.width * 0.42} ${ledge + 6} H${right - 30} L${right + 70} ${height + 40} H${screen.left + screen.width * 0.26} Z" fill="url(#road)" filter="url(#soft)"/>
  <g fill="${ink}"><rect x="${screen.left - 14}" y="${ledge - 2}" width="${screen.width + 28}" height="10"/><rect x="${screen.left}" y="${ledge - 15}" width="${screen.width}" height="2"/>${posts.join("")}</g>
  <path d="${speaker}" fill="${ink}" transform="translate(${right - 240} ${ledge - 1}) scale(1.25)"/>
  ${drawRain(width, height, random)}
  ${people.map(drawPerson).join("")}`)

  return { behind, front }
}
