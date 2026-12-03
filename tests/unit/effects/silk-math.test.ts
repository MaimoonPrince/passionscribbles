import { describe, expect, it } from 'vitest'

import { flowAngle, penBuckets, penPoint, silkCaps } from '@/lib/effects/silk-math'

// 2 × 2 RGBA: (0,0) ink at order 10, (1,0) faint ink (ignored), (0,1) paper, (1,1) ink at order 200.
const RGBA = [255, 10, 0, 255, 100, 20, 0, 255, 0, 0, 0, 255, 200, 200, 0, 255]

describe('silk pen points', () => {
  it('groups clear ink pixels by their reveal order, as pixel centres', () => {
    const b = penBuckets(RGBA, 2, 2)
    expect(b).toHaveLength(256)
    expect(b[10]).toEqual([0.25, 0.25])
    expect(b[200]).toEqual([0.75, 0.75])
    expect(b[20]).toEqual([]) // too faint
    expect(b.flat()).toHaveLength(4)
  })

  it('picks a point at the pen tip for the current progress', () => {
    const b = penBuckets(RGBA, 2, 2)
    const zero = () => 0
    expect(penPoint(b, 9 / 254, 1, zero)).toEqual([0.25, 0.25]) // bucket 10
    expect(penPoint(b, 199 / 254, 1, zero)).toEqual([0.75, 0.75]) // bucket 200
  })

  it('answers null when no ink is near the pen', () => {
    expect(penPoint(penBuckets(RGBA, 2, 2), 0.5, 1, () => 0)).toBeNull()
  })

  it('drifts smoothly and lightens with the governor', () => {
    expect(flowAngle(0, 0, 1, 0)).toBe(0)
    expect(Math.abs(flowAngle(10, 10, 0.0035, 1) - flowAngle(11, 10, 0.0035, 1))).toBeLessThan(0.02)
    expect(silkCaps(2)).toEqual({ pen: 320, hand: 140, mirror: 6 })
    expect(silkCaps(1).pen).toBeLessThan(silkCaps(2).pen)
  })
})
