import { type Recording } from './recording'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// The scroll table in docs/05 section 4.3, as fractions of each phase for scroll progress p (0–1).
export function heroPhases(p: number) {
  return {
    name: clamp01(p / 0.62),
    flourish: clamp01((p - 0.62) / 0.1),
    line: clamp01((p - 0.72) / 0.14),
    buttons: clamp01((p - 0.86) / 0.14),
    cue: p <= 0,
    nib: p > 0 && p < 0.72,
  }
}

// Stroke width from pen pressure (section 4.2).
export const lineWidth = (pressure: number, base: number) => base * (0.55 + 0.9 * pressure)

// Fit a recording (width ÷ height = ratio) inside a box without distorting it, centred.
export function fitToBox(ratio: number, boxWidth: number, boxHeight: number) {
  const width = boxWidth / boxHeight > ratio ? boxHeight * ratio : boxWidth
  const height = width / ratio
  return { width, height, left: (boxWidth - width) / 2, top: (boxHeight - height) / 2 }
}

// The finished name as SVG paths in a 1000-unit-wide box (the still shown without motion).
// Each stroke is a smooth quadratic curve through the midpoints, one width per stroke.
const n = (v: number) => +v.toFixed(1)
export const STILL_WIDTH = 1000
const STILL_BASE = 4.2 // ≈ 0.42% of the width, like the live pen

export function stillPaths(r: Recording): { d: string; width: number }[] {
  const h = (STILL_WIDTH * r.height) / r.width
  return r.strokes.map((stroke) => {
    const pts = stroke.map((p) => [n(p.x * STILL_WIDTH), n(p.y * h)] as const)
    const avg = stroke.reduce((s, p) => s + p.p, 0) / stroke.length
    let d = `M${pts[0][0]} ${pts[0][1]}`
    if (pts.length === 1) d += ` L${pts[0][0]} ${pts[0][1]}`
    for (let i = 1; i < pts.length - 1; i++) {
      const mid = [n((pts[i][0] + pts[i + 1][0]) / 2), n((pts[i][1] + pts[i + 1][1]) / 2)]
      d += ` Q${pts[i][0]} ${pts[i][1]} ${mid[0]} ${mid[1]}`
    }
    if (pts.length > 1) d += ` L${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]}`
    return { d, width: n(lineWidth(avg, STILL_BASE)) }
  })
}
