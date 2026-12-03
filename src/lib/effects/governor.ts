// The quality governor shared by the hero and Drawing effects (docs/08 section 10; D-047).
// Level 2 = full, 1 = lighter (lower resolution, fewer threads), 0 = off (the still lettering stays).
// It watches frame time; when frames average over 24 ms for 2 s it steps down one level.

export type Level = 0 | 1 | 2

export const SLOW_FRAME_MS = 24
export const SLOW_FOR_MS = 2000
const SMOOTHING = 0.1 // weight of the newest frame in the running average
const FRESH_AVERAGE = 16 // the average after a step down, so the next level gets a fair start

export type Governor = { level: Level; average: number; slowSince: number | null }

// Phones start one level lower (docs/08 section 3: "lighter but still interactive").
export const createGovernor = (phone: boolean): Governor => ({ level: phone ? 1 : 2, average: FRESH_AVERAGE, slowSince: null })

/** Feeds one frame's duration. Returns true when the level dropped on this frame. */
export function govern(g: Governor, frameMs: number, now: number): boolean {
  if (g.level === 0) return false
  g.average = g.average * (1 - SMOOTHING) + frameMs * SMOOTHING
  if (g.average <= SLOW_FRAME_MS) {
    g.slowSince = null
    return false
  }
  if (g.slowSince === null) {
    g.slowSince = now
    return false
  }
  if (now - g.slowSince <= SLOW_FOR_MS) return false
  g.level = (g.level - 1) as Level
  g.slowSince = null
  g.average = FRESH_AVERAGE
  return true
}

/** Canvas pixels per CSS pixel: at most 1.5 at full quality, 1 when lighter (and so on phones). */
export const pixelRatio = (level: Level, deviceRatio: number): number => (level >= 2 ? Math.min(deviceRatio || 1, 1.5) : 1)
