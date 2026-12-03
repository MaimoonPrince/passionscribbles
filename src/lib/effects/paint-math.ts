// Pure parts of the painting board (docs/08 section 6.6; D-050), kept apart for tests.

export const SAMPLE_W = 320 // the size a painting is analysed at
export const SAMPLE_H = 240

/**
 * Brush direction (radians) at every pixel of an RGBA image: along the edges, i.e. across the brightness
 * gradient, from a smoothed structure tensor, so strokes follow wheat, swirls, cheeks and the curl of a wave.
 */
export function brushDirections(c: ArrayLike<number>, w = SAMPLE_W, h = SAMPLE_H): Float32Array {
  const n = w * h
  const lum = new Float32Array(n)
  for (let i = 0; i < n; i++) lum[i] = 0.299 * c[i * 4] + 0.587 * c[i * 4 + 1] + 0.114 * c[i * 4 + 2]
  const xx = new Float32Array(n)
  const yy = new Float32Array(n)
  const xy = new Float32Array(n)
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const gx = lum[i - w + 1] + 2 * lum[i + 1] + lum[i + w + 1] - lum[i - w - 1] - 2 * lum[i - 1] - lum[i + w - 1]
      const gy = lum[i + w - 1] + 2 * lum[i + w] + lum[i + w + 1] - lum[i - w - 1] - 2 * lum[i - w] - lum[i - w + 1]
      xx[i] = gx * gx
      yy[i] = gy * gy
      xy[i] = gx * gy
    }
  const blur = (a: Float32Array, r: number) => {
    const t = new Float32Array(n)
    for (let y = 0; y < h; y++) {
      let s = 0
      for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]
      for (let x = 0; x < w; x++) {
        t[y * w + x] = s / (2 * r + 1)
        s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]
      for (let y = 0; y < h; y++) {
        a[y * w + x] = s / (2 * r + 1)
        s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]
      }
    }
  }
  blur(xx, 4)
  blur(yy, 4)
  blur(xy, 4)
  const angle = new Float32Array(n)
  for (let i = 0; i < n; i++) angle[i] = 0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2
  return angle
}

/** A stroke's width in CSS px: the more often a spot has been painted, the finer the stroke (about 2 at the finest). */
export const strokeWidth = (timesPainted: number, rand: number) => Math.max(2, 13 * Math.pow(0.78, timesPainted)) * (0.75 + rand * 0.5)

/** A touch richer than the photo of the canvas (saturation 1.28), plus a little jitter; whole 0–255 values. */
export function richer([r, g, b]: [number, number, number], jitter: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const grey = 0.3 * r + 0.59 * g + 0.11 * b
  const out = [r, g, b].map((v, i) => Math.max(0, Math.min(255, Math.round(grey + (v - grey) * 1.28 + jitter[i]))))
  return out as [number, number, number]
}

/** '#rrggbb' for canvas fill styles. */
export const toHex = (rgb: readonly number[]) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/**
 * The board keeps the visitor's painting through resizes. Phones fire resize when the address bar hides,
 * which changes only the height of the window; the board's size follows its width, so only a real width
 * change (2 px or more) rescales the picture. Nothing ever clears it except Clear and a new painting.
 */
export const needsRescale = (oldWidth: number, newWidth: number) => Math.abs(newWidth - oldWidth) >= 2

/** Only the newest painting request may change the board: earlier, slower loads are dropped. */
export function newestWins() {
  let latest = 0
  return { next: () => ++latest, isNewest: (ticket: number) => ticket === latest }
}
