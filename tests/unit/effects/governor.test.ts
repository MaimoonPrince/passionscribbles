import { describe, expect, it } from 'vitest'

import { createGovernor, govern, pixelRatio } from '@/lib/effects/governor'

// Feeds `ms`-long frames for `forMs` milliseconds, starting at `start`; returns the time reached and drops seen.
function run(g: ReturnType<typeof createGovernor>, ms: number, forMs: number, start = 0) {
  let now = start
  let drops = 0
  while (now < start + forMs) {
    now += ms
    if (govern(g, ms, now)) drops++
  }
  return { now, drops }
}

describe('quality governor', () => {
  it('starts at full quality on a computer and one level lower on a phone', () => {
    expect(createGovernor(false).level).toBe(2)
    expect(createGovernor(true).level).toBe(1)
  })

  it('never steps down while frames stay at 60 fps', () => {
    const g = createGovernor(false)
    expect(run(g, 16.7, 20_000).drops).toBe(0)
    expect(g.level).toBe(2)
  })

  it('steps down once frames average over 24 ms for 2 s, then gives the next level a fresh start', () => {
    const g = createGovernor(false)
    const first = run(g, 40, 1_900)
    expect(first.drops).toBe(0) // under 2 s of slow frames
    let now = first.now
    while (!govern(g, 40, (now += 40)));
    expect(now).toBeGreaterThan(2_000)
    expect(now).toBeLessThan(2_400)
    expect(g.level).toBe(1)
    expect(g.average).toBe(16)
    // the lighter level gets its own 2 s before it can step down again
    expect(run(g, 40, 1_900, now).drops).toBe(0)
  })

  it('keeps going down to 0 (effects off) and then stays there', () => {
    const g = createGovernor(false)
    run(g, 50, 20_000)
    expect(g.level).toBe(0)
    expect(govern(g, 50, 30_000)).toBe(false)
  })

  it('forgives a short burst of slow frames', () => {
    const g = createGovernor(false)
    let { now } = run(g, 40, 1_500)
    now = run(g, 10, 3_000, now).now // recovers before the 2 s are up
    run(g, 40, 1_500, now)
    expect(g.level).toBe(2)
  })

  it('caps the canvas pixel ratio at 1.5, and 1 when lighter', () => {
    expect(pixelRatio(2, 3)).toBe(1.5)
    expect(pixelRatio(2, 1.25)).toBe(1.25)
    expect(pixelRatio(2, 0)).toBe(1)
    expect(pixelRatio(1, 3)).toBe(1)
  })
})
