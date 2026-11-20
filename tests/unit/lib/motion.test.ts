import { describe, expect, it } from 'vitest'

import { reelOffsets, revealProgress, sliderFromPointer, sliderKey, stackScale, wordOpacity } from '@/lib/motion'

describe('reelOffsets (docs/05 section 5: offset = (scrollY - reelTop + viewportHeight) × 0.28)', () => {
  it('starts row one at -180px and row two at the negative when the reel first appears', () => {
    // reel top (in page coordinates) 1000, viewport 800: it enters at scrollY 200
    expect(reelOffsets(200, 1000, 800)).toEqual({ one: -180, two: 180 })
  })

  it('moves the rows in opposite directions as you scroll', () => {
    const { one, two } = reelOffsets(700, 1000, 800) // offset = 500 × 0.28 = 140
    expect(one).toBeCloseTo(-40)
    expect(two).toBeCloseTo(40)
  })

  it('stops when you stop: the same scroll position gives the same offsets', () => {
    expect(reelOffsets(512, 1000, 800)).toEqual(reelOffsets(512, 1000, 800))
  })
})

describe('revealProgress (paragraph top at 82% of the viewport → bottom at 30%)', () => {
  const vh = 1000
  it('is 0 before the paragraph top reaches 82% of the viewport', () => {
    expect(revealProgress({ top: 900, height: 200 }, vh)).toBe(0)
  })

  it('is 1 once the paragraph bottom has passed 30% of the viewport', () => {
    expect(revealProgress({ top: 50, height: 200 }, vh)).toBe(1)
  })

  it('moves linearly in between', () => {
    // start top 820; end top = 300 - 200 = 100; halfway top = 460
    expect(revealProgress({ top: 460, height: 200 }, vh)).toBeCloseTo(0.5)
  })
})

describe('wordOpacity: words resolve in reading order from .22 to 1', () => {
  it('starts every word at .22', () => {
    expect(wordOpacity(0, 10, 0)).toBeCloseTo(0.22)
    expect(wordOpacity(9, 10, 0)).toBeCloseTo(0.22)
  })

  it('finishes every word at 1', () => {
    expect(wordOpacity(0, 10, 1)).toBe(1)
    expect(wordOpacity(9, 10, 1)).toBe(1)
  })

  it('resolves earlier words first', () => {
    expect(wordOpacity(1, 10, 0.3)).toBeGreaterThan(wordOpacity(5, 10, 0.3))
  })
})

describe('stackScale: 1 − (2 − index) × 0.03, driven by the stack progress', () => {
  it('leaves every card at full size before the stack starts', () => {
    expect([0, 1, 2].map((i) => stackScale(i, 0))).toEqual([1, 1, 1])
  })

  it('shrinks the cards behind once stacked; the front card stays full size', () => {
    expect(stackScale(0, 1)).toBeCloseTo(0.94)
    expect(stackScale(1, 1)).toBeCloseTo(0.97)
    expect(stackScale(2, 1)).toBe(1)
  })

  it('unwinds going back up', () => {
    expect(stackScale(0, 0.5)).toBeCloseTo(0.97)
  })
})

describe('before/after slider: pointer 1:1, arrow keys 5%', () => {
  const box = { left: 100, width: 400 }
  it('puts the handle exactly under the pointer', () => {
    expect(sliderFromPointer(100, box)).toBe(0)
    expect(sliderFromPointer(300, box)).toBe(50)
    expect(sliderFromPointer(400, box)).toBe(75)
  })

  it('stays inside the frame when the pointer leaves it', () => {
    expect(sliderFromPointer(20, box)).toBe(0)
    expect(sliderFromPointer(900, box)).toBe(100)
  })

  it('moves 5% per arrow key and stops at the ends', () => {
    expect(sliderKey('ArrowRight', 50)).toBe(55)
    expect(sliderKey('ArrowLeft', 50)).toBe(45)
    expect(sliderKey('ArrowUp', 98)).toBe(100)
    expect(sliderKey('ArrowDown', 3)).toBe(0)
  })

  it('jumps with Home and End, and ignores other keys', () => {
    expect(sliderKey('Home', 40)).toBe(0)
    expect(sliderKey('End', 40)).toBe(100)
    expect(sliderKey('Tab', 40)).toBeNull()
  })
})
