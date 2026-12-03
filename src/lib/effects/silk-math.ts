// Pure parts of the silk threads (docs/08 section 8), kept apart for tests.

/**
 * Groups the lettering's ink pixels by reveal order, so threads can start at the pen tip: bucket k holds
 * [u, v, u, v, …] (0–1) for the pixels whose order byte (G) is k. Reads RGBA from a small copy of
 * lettering.webp; only clear ink (R above 140) counts.
 */
export function penBuckets(rgba: ArrayLike<number>, w: number, h: number): number[][] {
  const buckets: number[][] = Array.from({ length: 256 }, () => [])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (rgba[i] > 140 && rgba[i + 1] > 0) buckets[rgba[i + 1]].push((x + 0.5) / w, (y + 0.5) / h)
    }
  return buckets
}

/**
 * A point near the pen tip for a writing progress of 0–1: a random ink pixel from the newest few buckets.
 * `rand` returns 0–1 (Math.random in the page, fixed in tests).
 */
export function penPoint(buckets: number[][], progress: number, spread: number, rand: () => number): [number, number] | null {
  const k = Math.round(Math.min(1, Math.max(0, progress)) * 254) + 1
  for (let tries = 0; tries < 6; tries++) {
    const b = buckets[Math.max(1, Math.min(255, k - Math.floor(rand() * spread)))]
    if (b && b.length) {
      const j = Math.floor(rand() * (b.length / 2))
      return [b[j * 2], b[j * 2 + 1]]
    }
  }
  return null
}

/** The slow, swirling direction (radians) a thread drifts in at (x, y) and time t: three soft waves. */
export const flowAngle = (x: number, y: number, scale: number, t: number) =>
  (Math.sin(x * scale * 1.7 + t) + Math.sin(y * scale * 1.3 - t * 0.8) + Math.sin((x + y) * scale * 0.9 + t * 1.6)) * 1.3

/** How many threads may live at once: fewer, and mirrored fewer times, when the governor lightens. */
export const silkCaps = (level: number) => (level >= 2 ? { pen: 320, hand: 140, mirror: 6 } : { pen: 140, hand: 60, mirror: 4 })
