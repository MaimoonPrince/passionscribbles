import { describe, expect, it } from 'vitest'

import { brushDirections, needsRescale, newestWins, richer, strokeWidth, toHex } from '@/lib/effects/paint-math'

// An RGBA image whose brightness changes only along x (vertical stripes) or only along y.
function stripes(w: number, h: number, along: 'x' | 'y') {
  const c = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = ((along === 'x' ? x : y) % 8) * 30
      c.set([v, v, v, 255], (y * w + x) * 4)
    }
  return c
}

const mid = (a: Float32Array, w: number, h: number) => a[Math.floor(h / 2) * w + Math.floor(w / 2)]

describe('painting board maths', () => {
  it('runs brush strokes along the edges, not across them', () => {
    const w = 40
    const h = 30
    // vertical stripes: strokes go up and down (±π/2); horizontal stripes: strokes go sideways (0 or π)
    expect(Math.abs(Math.sin(mid(brushDirections(stripes(w, h, 'x'), w, h), w, h)))).toBeCloseTo(1, 2)
    expect(Math.abs(Math.cos(mid(brushDirections(stripes(w, h, 'y'), w, h), w, h)))).toBeCloseTo(1, 2)
  })

  it('makes strokes finer where the board is painted again, never under 2 px', () => {
    expect(strokeWidth(0, 0.5)).toBe(13)
    expect(strokeWidth(1, 0.5)).toBeCloseTo(13 * 0.78)
    expect(strokeWidth(3, 0.5)).toBeLessThan(strokeWidth(2, 0.5))
    expect(strokeWidth(40, 0)).toBe(1.5) // 2 × 0.75
  })

  it('enriches colours a little and keeps them in range', () => {
    expect(richer([128, 128, 128])).toEqual([128, 128, 128]) // grey stays grey
    const [r, , b] = richer([200, 100, 50])
    expect(r).toBeGreaterThan(200)
    expect(b).toBeLessThan(50)
    expect(richer([255, 0, 0], [20, -20, 0])).toEqual([255, 0, 0])
    expect(toHex([255, 7, 236])).toBe('#ff07ec')
  })

  it('rescales only when the width really changed (the address bar hiding is not a resize)', () => {
    expect(needsRescale(600, 600)).toBe(false)
    expect(needsRescale(600, 601)).toBe(false)
    expect(needsRescale(600, 900)).toBe(true)
  })

  it('lets only the newest painting request change the board', () => {
    const seq = newestWins()
    const first = seq.next()
    const second = seq.next()
    expect(seq.isNewest(first)).toBe(false)
    expect(seq.isNewest(second)).toBe(true)
  })
})
