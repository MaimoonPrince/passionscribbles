import { aspectOf, type Point, type Recording, type Stroke } from './recording'

const segLength = (a: Point, b: Point, aspect: number) => Math.hypot(b.x - a.x, (b.y - a.y) * aspect)

export const strokeLength = (stroke: Stroke, aspect: number) =>
  stroke.slice(1).reduce((sum, p, i) => sum + segLength(stroke[i], p, aspect), 0)

export const totalLength = (r: Recording) => r.strokes.reduce((sum, s) => sum + strokeLength(s, aspectOf(r)), 0)

export type Located = { stroke: number; index: number; fraction: number; x: number; y: number; angle: number }

// Where the pen is after writing `distance` of ink, in stroke order. Pen lifts take no distance.
export function locate(r: Recording, distance: number): Located {
  const aspect = aspectOf(r)
  const angleOf = (a: Point, b: Point) => Math.atan2((b.y - a.y) * aspect, b.x - a.x)
  let left = Math.max(0, distance)
  for (let s = 0; s < r.strokes.length; s++) {
    const stroke = r.strokes[s]
    for (let i = 1; i < stroke.length; i++) {
      const len = segLength(stroke[i - 1], stroke[i], aspect)
      if (left <= len && len > 0) {
        const f = left / len
        const a = stroke[i - 1]
        const b = stroke[i]
        return { stroke: s, index: i - 1, fraction: f, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: angleOf(a, b) }
      }
      left -= len
    }
  }
  const s = r.strokes.length - 1
  const last = r.strokes[s]
  const end = last[last.length - 1]
  const angle = last.length > 1 ? angleOf(last[last.length - 2], end) : 0
  return { stroke: s, index: Math.max(0, last.length - 2), fraction: 1, x: end.x, y: end.y, angle }
}

// Ramer–Douglas–Peucker on one stroke; tolerance in canvas widths.
function simplifyStroke(points: Stroke, tolerance: number, aspect: number): Stroke {
  if (points.length < 3) return points
  const first = points[0]
  const last = points[points.length - 1]
  const dx = last.x - first.x
  const dy = (last.y - first.y) * aspect
  const len2 = dx * dx + dy * dy
  let worst = 0
  let at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const px = points[i].x - first.x
    const py = (points[i].y - first.y) * aspect
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / len2))
    const d = Math.hypot(px - t * dx, py - t * dy)
    if (d > worst) {
      worst = d
      at = i
    }
  }
  if (worst <= tolerance) return [first, last]
  return [...simplifyStroke(points.slice(0, at + 1), tolerance, aspect).slice(0, -1), ...simplifyStroke(points.slice(at), tolerance, aspect)]
}

export const simplifyRecording = (r: Recording, tolerance = 0.0015): Recording => ({
  ...r,
  strokes: r.strokes.map((s) => simplifyStroke(s, tolerance, aspectOf(r))),
})

// The underline flourish: a last stroke that is long (half the writing's width or more) and flat.
export function isFlourish(stroke: Stroke, all: Stroke[], aspect: number): boolean {
  if (all.length < 2 || all[all.length - 1] !== stroke) return false
  const xs = (pts: Point[]) => pts.map((p) => p.x)
  const allX = xs(all.flat())
  const writingWidth = Math.max(...allX) - Math.min(...allX)
  const width = Math.max(...xs(stroke)) - Math.min(...xs(stroke))
  const ys = stroke.map((p) => p.y * aspect)
  const height = Math.max(...ys) - Math.min(...ys)
  return width >= 0.5 * writingWidth && height <= 0.25 * width
}

export function splitFlourish(r: Recording): { name: Recording; flourish: Stroke | null } {
  const last = r.strokes[r.strokes.length - 1]
  return isFlourish(last, r.strokes, aspectOf(r))
    ? { name: { ...r, strokes: r.strokes.slice(0, -1) }, flourish: last }
    : { name: r, flourish: null }
}
