import { describe, expect, it } from 'vitest'

import {
  fitToBox,
  heroPhases,
  isFlourish,
  lineWidth,
  locate,
  parseRecording,
  simplifyRecording,
  splitFlourish,
  strokeLength,
  stillPaths,
  type Recording,
} from '@/lib/handwriting'

// Synthetic strokes only (straight lines and corners), never lettering.
const pt = (x: number, y: number, t = 0, p = 0.5) => ({ x, y, t, p })
const rec = (strokes: Recording['strokes'], width = 1000, height = 500): Recording => ({ version: 1, width, height, strokes })

describe('parseRecording: only well-formed recordings are accepted', () => {
  it('accepts a valid recording', () => {
    const r = parseRecording(rec([[pt(0.1, 0.2), pt(0.3, 0.4)]]))
    expect(r.ok).toBe(true)
  })

  it.each([
    ['coordinates outside 0–1', rec([[pt(1.5, 0.2)]])],
    ['pressure outside 0–1', rec([[pt(0.1, 0.2, 0, 2)]])],
    ['no strokes', rec([])],
    ['an empty stroke', rec([[]])],
    ['a wrong version', { ...rec([[pt(0.1, 0.1)]]), version: 2 }],
    ['not an object', 'hello'],
  ])('refuses %s', (_name, input) => {
    expect(parseRecording(input).ok).toBe(false)
  })
})

describe('lengths (measured in canvas widths, so the page shape does not distort them)', () => {
  it('measures a horizontal stroke', () => {
    expect(strokeLength([pt(0, 0), pt(0.5, 0)], 0.5)).toBeCloseTo(0.5)
  })

  it('scales vertical distance by the canvas shape (height ÷ width)', () => {
    // 0.5 of a canvas that is half as tall as it is wide is 0.25 widths.
    expect(strokeLength([pt(0, 0), pt(0, 0.5)], 0.5)).toBeCloseTo(0.25)
  })
})

describe('locate: how far the pen has written → where it is', () => {
  const two = rec([
    [pt(0, 0.5), pt(0.4, 0.5)], // 0.4 long
    [pt(0.6, 0.5), pt(0.6, 0.9)], // 0.2 long (0.4 × aspect 0.5)
  ])

  it('walks along the first stroke', () => {
    const at = locate(two, 0.2)
    expect(at.stroke).toBe(0)
    expect(at.x).toBeCloseTo(0.2)
    expect(at.y).toBeCloseTo(0.5)
  })

  it('jumps across a pen lift without using any distance', () => {
    const at = locate(two, 0.4 + 0.1)
    expect(at.stroke).toBe(1)
    expect(at.x).toBeCloseTo(0.6)
    expect(at.y).toBeCloseTo(0.7)
  })

  it('reports the direction of travel (for the nib)', () => {
    expect(locate(two, 0.1).angle).toBeCloseTo(0) // moving right
    expect(locate(two, 0.5).angle).toBeCloseTo(Math.PI / 2) // moving down
  })

  it('clamps before the start and after the end', () => {
    expect(locate(two, -1)).toMatchObject({ stroke: 0, x: 0, y: 0.5 })
    expect(locate(two, 99)).toMatchObject({ stroke: 1, x: 0.6, y: 0.9 })
  })
})

describe('simplify (Ramer–Douglas–Peucker, tolerance 0.0015 of the width)', () => {
  it('drops points that lie on a straight line and keeps the ends', () => {
    const line = Array.from({ length: 50 }, (_, i) => pt(i / 49, 0.5, i * 10))
    const out = simplifyRecording(rec([line]))
    expect(out.strokes[0]).toHaveLength(2)
    expect(out.strokes[0][0]).toEqual(line[0])
    expect(out.strokes[0][1]).toEqual(line[49])
  })

  it('keeps a real corner', () => {
    const corner = [pt(0, 0), pt(0.25, 0), pt(0.5, 0), pt(0.5, 0.25), pt(0.5, 0.5)]
    const out = simplifyRecording(rec([corner]))
    expect(out.strokes[0].map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [0.5, 0],
      [0.5, 0.5],
    ])
  })

  it('keeps wobbles bigger than the tolerance', () => {
    const wobble = [pt(0, 0.5), pt(0.5, 0.51), pt(1, 0.5)] // 0.01 × aspect 0.5 = 0.005 > 0.0015
    expect(simplifyRecording(rec([wobble])).strokes[0]).toHaveLength(3)
  })
})

describe('the underline flourish', () => {
  const name = [pt(0.1, 0.3), pt(0.2, 0.6), pt(0.3, 0.3)]
  const underline = [pt(0.05, 0.8), pt(0.9, 0.82)]

  it('is a last stroke that is long and flat', () => {
    expect(isFlourish(underline, [name, underline], 0.5)).toBe(true)
    expect(isFlourish(name, [name], 0.5)).toBe(false)
  })

  it('is split off so the name and the flourish get their own scroll ranges', () => {
    expect(splitFlourish(rec([name, underline]))).toMatchObject({ name: { strokes: [name] }, flourish: underline })
    expect(splitFlourish(rec([name]))).toMatchObject({ name: { strokes: [name] }, flourish: null })
  })
})

describe('heroPhases: the scroll table in docs/05 section 4.3', () => {
  it('writes the name from 0 to 0.62', () => {
    expect(heroPhases(0).name).toBe(0)
    expect(heroPhases(0.31).name).toBeCloseTo(0.5)
    expect(heroPhases(0.62).name).toBe(1)
  })

  it('draws the flourish from 0.62 to 0.72', () => {
    expect(heroPhases(0.62).flourish).toBe(0)
    expect(heroPhases(0.67).flourish).toBeCloseTo(0.5)
    expect(heroPhases(0.8).flourish).toBe(1)
  })

  it('resolves the line from 0.72 to 0.86 and the buttons from 0.86 to 1', () => {
    expect(heroPhases(0.72).line).toBe(0)
    expect(heroPhases(0.79).line).toBeCloseTo(0.5)
    expect(heroPhases(0.86).buttons).toBe(0)
    expect(heroPhases(1).buttons).toBe(1)
  })

  it('shows the cue only before the first scroll, and the nib only mid-way', () => {
    expect(heroPhases(0)).toMatchObject({ cue: true, nib: false })
    expect(heroPhases(0.3)).toMatchObject({ cue: false, nib: true })
    expect(heroPhases(1)).toMatchObject({ cue: false, nib: false })
  })
})

describe('lineWidth from pressure: base × (0.55 + 0.9 × pressure)', () => {
  it('follows the formula', () => {
    expect(lineWidth(0, 4)).toBeCloseTo(2.2)
    expect(lineWidth(0.5, 4)).toBeCloseTo(4)
    expect(lineWidth(1, 4)).toBeCloseTo(5.8)
  })
})

describe('fitToBox: the recording keeps its shape inside the hero', () => {
  it('fits a wide recording to the box width and centres it', () => {
    const fit = fitToBox(2, 400, 400) // recording is twice as wide as tall
    expect(fit.width).toBe(400)
    expect(fit.height).toBe(200)
    expect(fit.left).toBe(0)
    expect(fit.top).toBe(100)
  })

  it('fits a tall recording to the box height', () => {
    const fit = fitToBox(0.5, 400, 400)
    expect(fit).toEqual({ width: 200, height: 400, left: 100, top: 0 })
  })
})

describe('stillPaths: the finished name as SVG paths', () => {
  it('draws each stroke as a smooth curve through midpoints, in a 1000-unit-wide box', () => {
    const [path] = stillPaths(rec([[pt(0, 0), pt(0.5, 0), pt(1, 0)]], 1000, 500))
    expect(path.d).toBe('M0 0 Q500 0 750 0 L1000 0')
    expect(path.width).toBeGreaterThan(0)
  })

  it('draws a single tap as a dot', () => {
    const [path] = stillPaths(rec([[pt(0.5, 0.5)]], 1000, 500))
    expect(path.d).toBe('M500 250 L500 250')
  })
})
