// The numbers in docs/05 section 5, as pure functions (unit-tested). The browser code only reads
// the scroll position and element boxes once per frame and applies these.

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// Proof reel: offset = (scrollY − reelTop + viewportHeight) × 0.28; row one at offset − 180px,
// row two at the negative. Driven by scroll position only, so stopping the scroll stops the rows.
export function reelOffsets(scrollY: number, reelTop: number, viewportHeight: number) {
  const offset = (scrollY - reelTop + viewportHeight) * 0.28
  return { one: offset - 180, two: -(offset - 180) }
}

// Word reveal: 0 when the paragraph top is at 82% of the viewport, 1 when its bottom reaches 30%.
export function revealProgress(box: { top: number; height: number }, viewportHeight: number) {
  const start = 0.82 * viewportHeight
  const end = 0.3 * viewportHeight - box.height
  return clamp01((start - box.top) / (start - end))
}

// Word i of n, at reveal progress p: from .22 to 1, in reading order.
export function wordOpacity(i: number, n: number, p: number) {
  const local = clamp01(p * n - i)
  return 0.22 + 0.78 * local
}

// Stacking reasons: scale target 1 − (2 − index) × 0.03, eased in by the stack's scroll progress.
export const stackScale = (index: number, progress: number) => 1 - (2 - index) * 0.03 * clamp01(progress)

// Before/after slider (section 5): the handle follows the pointer 1:1, as a percentage of the frame's
// width, and the arrow keys move it 5%. Home and End go to the ends. Other keys return null.
export const sliderFromPointer = (clientX: number, box: { left: number; width: number }) =>
  Math.round(clamp01((clientX - box.left) / Math.max(1, box.width)) * 1000) / 10

export function sliderKey(key: string, value: number): number | null {
  const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[key]
  if (step !== undefined) return Math.min(100, Math.max(0, value + step))
  if (key === 'Home') return 0
  if (key === 'End') return 100
  return null
}
