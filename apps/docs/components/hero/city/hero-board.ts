/*
 * The big board in the bend of the street, which shows the current slide.
 * Metres, with y up, and the canyon running along negative z. The viewer hovers
 * near the origin. x, y and z are the middle of the board.
 */
const width = 95

export const heroBoard = {
  height: (width * 9) / 16,
  width,
  x: 61,
  y: 47.5,
  yaw: -0.755,
  z: -183,
}
