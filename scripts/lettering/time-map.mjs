// The maths behind build-lettering.mjs, kept apart so it can be unit-tested
// (tests/unit/lettering/time-map.test.ts). Pure functions over plain typed arrays; no ffmpeg, no files.

/**
 * The drawing canvas in a screen-recording frame: the rows and columns that are mostly bright.
 * @param {Uint8Array} grey one byte per pixel
 * @param {number} w
 * @param {number} h
 * @param {number} [inset] pixels to drop at each edge, so the canvas border never counts as ink
 */
export function findCanvas(grey, w, h, inset = 6) {
  const rows = []
  for (let y = 0; y < h; y++) {
    let n = 0
    for (let x = 0; x < w; x++) if (grey[y * w + x] > 200) n++
    if (n > w * 0.45) rows.push(y)
  }
  const cols = []
  for (let x = 0; x < w; x++) {
    let n = 0
    for (let y = 0; y < h; y++) if (grey[y * w + x] > 200) n++
    if (n > h * 0.45) cols.push(x)
  }
  if (!rows.length || !cols.length) return null
  const crop = {
    x: cols[0] + inset,
    y: rows[0] + inset,
    w: cols.at(-1) - cols[0] - 2 * inset,
    h: rows.at(-1) - rows[0] - 2 * inset,
  }
  crop.w -= crop.w % 2 // ffmpeg's crop wants even sizes
  crop.h -= crop.h % 2
  return crop
}

/**
 * Follows every pixel through the frames and remembers when its FINAL dark run began, so a stroke that
 * was drawn and undone doesn't count. A frame where many dark pixels suddenly turn light (a menu sliding
 * over the canvas, a clear) is treated as covered: it can't end a dark run.
 * @param {number} n pixels per frame
 * @param {number} dark luminance below this is ink
 */
export function createRunTracker(n, dark) {
  const lastLight = new Int32Array(n).fill(-1)
  const isDark = new Uint8Array(n)
  const state = {
    frames: 0,
    skipped: 0,
    lastLight,
    isDark,
    /** @param {Uint8Array} frame */
    take: (frame) => {
      let darkNow = 0
      let flips = 0
      for (let i = 0; i < n; i++) {
        const d = frame[i] < dark ? 1 : 0
        if (isDark[i] && !d) flips++
        darkNow += d
      }
      const covered = state.frames > 0 && flips > Math.max(400, darkNow * 0.03)
      if (covered) state.skipped++
      for (let i = 0; i < n; i++) {
        const d = frame[i] < dark ? 1 : 0
        if (!covered && !d) lastLight[i] = state.frames
        isDark[i] = d
      }
      state.frames++
    },
  }
  return state
}

/** Ink coverage (0–255) from luminance: paper (≥120) is 0, full ink (≤45) is 255, the drop shadow (~160) is 0. */
export const inkAlpha = (v) =>
  Math.max(0, Math.min(255, Math.round(((120 - v) / (120 - 45)) * 255)))

/**
 * Reveal times (0–1) for the pixels that end dark; -1 elsewhere. 70% equalised by rank, so ink appears at
 * an even pace, plus 30% of her real timing, so long pauses still read as a breath. Then the times spread
 * into neighbouring pixels a few passes, so anti-aliased edges have one too.
 * @param {ReturnType<typeof createRunTracker>} tracker
 * @param {number} w
 * @param {number} h
 */
export function revealTimes(tracker, w, h) {
  const n = w * h
  const t = new Float32Array(n).fill(-1)
  const times = []
  for (let i = 0; i < n; i++) if (tracker.isDark[i]) times.push((t[i] = tracker.lastLight[i] + 1))
  if (!times.length) return t
  const sorted = Float32Array.from(times).sort()
  const rank = (v) => {
    let lo = 0
    let hi = sorted.length
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (sorted[m] < v) lo = m + 1
      else hi = m
    }
    return lo / sorted.length
  }
  const tMin = sorted[0]
  const tMax = sorted.at(-1)
  for (let i = 0; i < n; i++)
    if (t[i] >= 0) t[i] = 0.7 * rank(t[i]) + 0.3 * ((t[i] - tMin) / Math.max(1, tMax - tMin))
  for (let pass = 0; pass < 4; pass++) {
    const next = Float32Array.from(t)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        if (t[i] >= 0) continue
        let best = -1
        for (const j of [i - 1, i + 1, i - w, i + w])
          if (t[j] >= 0 && (best < 0 || t[j] < best)) best = t[j]
        next[i] = best
      }
    t.set(next)
  }
  return t
}

/** The byte stored in the G channel: 1–255 in reveal order (0 is kept for "no ink"); unknown times show last. */
export const orderByte = (v) => (v >= 0 ? 1 + Math.round(Math.min(1, v) * 254) : 255)

/**
 * The box around the lettering (coverage above `threshold`) with a margin, clamped to the image.
 * @param {Uint8Array} alpha
 * @param {number} w
 * @param {number} h
 */
export function trimBox(alpha, w, h, threshold = 20, margin = 24) {
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (alpha[y * w + x] > threshold) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
  if (maxX < 0) return null
  minX = Math.max(0, minX - margin)
  minY = Math.max(0, minY - margin)
  maxX = Math.min(w - 1, maxX + margin)
  maxY = Math.min(h - 1, maxY + margin)
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}
