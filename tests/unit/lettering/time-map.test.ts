import { describe, expect, it } from 'vitest'

import { createRunTracker, findCanvas, inkAlpha, orderByte, revealTimes, trimBox } from '../../../scripts/lettering/time-map.mjs'

const PAPER = 230
const INK = 30

// A w × h frame of paper with some pixels inked.
const frame = (w: number, h: number, ink: number[] = []) => {
  const f = new Uint8Array(w * h).fill(PAPER)
  for (const i of ink) f[i] = INK
  return f
}

describe('findCanvas', () => {
  it('finds the bright rectangle inside a dark screen, inset and even-sized', () => {
    const w = 40
    const h = 30
    const g = new Uint8Array(w * h).fill(20) // app chrome
    for (let y = 5; y < 26; y++) for (let x = 8; x < 33; x++) g[y * w + x] = 240
    expect(findCanvas(g, w, h, 2)).toEqual({ x: 10, y: 7, w: 20, h: 16 })
  })

  it('answers null when there is no canvas', () => {
    expect(findCanvas(new Uint8Array(100).fill(10), 10, 10)).toBeNull()
  })
})

describe('createRunTracker', () => {
  it('keeps the frame where each pixel became ink for the last time', () => {
    const t = createRunTracker(4, 95)
    t.take(frame(4, 1)) // 0: all paper
    t.take(frame(4, 1, [0])) // 1: pixel 0 inked
    t.take(frame(4, 1, [0, 1])) // 2: pixel 1 inked
    t.take(frame(4, 1, [0])) // 3: pixel 1 undone
    t.take(frame(4, 1, [0, 1, 2])) // 4: pixels 1 and 2 inked
    expect(Array.from(t.isDark)).toEqual([1, 1, 1, 0])
    // its dark run starts the frame after the last light frame
    expect(t.lastLight[0] + 1).toBe(1)
    expect(t.lastLight[1] + 1).toBe(4)
    expect(t.lastLight[2] + 1).toBe(4)
    expect(t.frames).toBe(5)
    expect(t.skipped).toBe(0)
  })

  it('skips a frame where a large share of ink turns light at once (a menu over the canvas)', () => {
    const n = 2000
    const ink = Array.from({ length: 1000 }, (_, i) => i)
    const t = createRunTracker(n, 95)
    t.take(frame(n, 1, ink)) // 0: written
    t.take(frame(n, 1)) // 1: everything covered by a light menu
    t.take(frame(n, 1, ink)) // 2: menu gone
    expect(t.skipped).toBe(1)
    expect(t.lastLight[0]).toBe(-1) // the covered frame never ended the stroke's dark run
  })
})

describe('inkAlpha', () => {
  it('drops paper and the soft drop shadow, keeps full ink', () => {
    expect(inkAlpha(230)).toBe(0) // paper
    expect(inkAlpha(160)).toBe(0) // drop shadow
    expect(inkAlpha(120)).toBe(0)
    expect(inkAlpha(45)).toBe(255)
    expect(inkAlpha(10)).toBe(255)
    expect(inkAlpha(82.5)).toBe(128) // halfway
  })
})

describe('revealTimes', () => {
  it('keeps her order, spreads times evenly from 0 to under 1, and gives edge pixels a time', () => {
    const w = 5
    const h = 5
    const t = createRunTracker(w * h, 95)
    const row = (x: number) => 2 * w + x // middle row
    t.take(frame(w, h))
    t.take(frame(w, h, [row(1)]))
    t.take(frame(w, h, [row(1), row(2)]))
    t.take(frame(w, h, [row(1), row(2), row(3)]))
    const r = revealTimes(t, w, h)
    expect(r[row(1)]).toBe(0)
    expect(r[row(1)]).toBeLessThan(r[row(2)])
    expect(r[row(2)]).toBeLessThan(r[row(3)])
    expect(r[row(3)]).toBeLessThan(1)
    // a paper pixel next to a stroke takes the stroke's earliest neighbouring time
    expect(r[w + 2]).toBe(r[row(2)]) // the paper pixel just above the second stroke pixel
    expect(r[row(0)]).toBe(-1) // on the image edge: never filled
  })

  it('returns all -1 when nothing is inked', () => {
    const t = createRunTracker(9, 95)
    t.take(frame(3, 3))
    expect(Array.from(revealTimes(t, 3, 3))).toEqual(Array(9).fill(-1))
  })
})

describe('orderByte', () => {
  it('maps 0–1 to 1–255 and keeps 0 for no ink', () => {
    expect(orderByte(0)).toBe(1)
    expect(orderByte(1)).toBe(255)
    expect(orderByte(0.5)).toBe(128)
    expect(orderByte(-1)).toBe(255) // unknown: shows last
  })
})

describe('trimBox', () => {
  it('boxes the ink with a clamped margin', () => {
    const w = 10
    const h = 10
    const a = new Uint8Array(w * h)
    a[4 * w + 3] = 200
    a[6 * w + 7] = 30
    a[0] = 10 // below the threshold
    expect(trimBox(a, w, h, 20, 2)).toEqual({ x: 1, y: 2, w: 9, h: 7 })
  })

  it('answers null for an empty image', () => {
    expect(trimBox(new Uint8Array(4), 2, 2)).toBeNull()
  })
})
