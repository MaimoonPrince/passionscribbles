import { describe, expect, it } from 'vitest'

import { addLine, BAG_MAX_LINES, parseBag, removeLine, serialiseBag, setQuantity, type BagLine } from '@/lib/bag/cookie'

const enc = (value: unknown) => encodeURIComponent(JSON.stringify(value))

// The bag cookie holds only variant IDs and quantities (docs/02 section 7). Prices never live here.
describe('parseBag: reads the cookie and drops anything odd', () => {
  it('reads a good cookie', () => {
    expect(parseBag(enc([{ v: 'a', q: 2 }, { v: 'b', q: 1 }]))).toEqual([
      { variantId: 'a', quantity: 2 },
      { variantId: 'b', quantity: 1 },
    ])
  })

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not JSON', 'hello'],
    ['broken encoding', '%E0%A4%A'],
    ['an object, not a list', enc({ v: 'a', q: 1 })],
    ['a number', enc(5)],
  ])('gives an empty bag for a %s cookie', (_name, raw) => {
    expect(parseBag(raw)).toEqual([])
  })

  it('drops lines with a bad quantity or id, keeping the good ones', () => {
    const raw = enc([
      { v: 'good', q: 1 },
      { v: 'neg', q: -1 },
      { v: 'zero', q: 0 },
      { v: 'frac', q: 1.5 },
      { v: 'text', q: '2' },
      { v: 'huge', q: 11 },
      { v: '', q: 1 },
      { v: 'x'.repeat(65), q: 1 },
      { q: 1 },
      { v: 5, q: 1 },
      'junk',
      null,
    ])
    expect(parseBag(raw)).toEqual([{ variantId: 'good', quantity: 1 }])
  })

  it('ignores any price or other field someone adds to the cookie', () => {
    expect(parseBag(enc([{ v: 'a', q: 1, price: 1, pricePaise: 100 }]))).toEqual([{ variantId: 'a', quantity: 1 }])
  })

  it('keeps the first copy of a repeated line', () => {
    expect(parseBag(enc([{ v: 'a', q: 2 }, { v: 'a', q: 5 }]))).toEqual([{ variantId: 'a', quantity: 2 }])
  })

  it(`keeps at most ${BAG_MAX_LINES} lines`, () => {
    const raw = enc(Array.from({ length: 25 }, (_, i) => ({ v: `v${i}`, q: 1 })))
    expect(parseBag(raw)).toHaveLength(BAG_MAX_LINES)
  })

  it('round-trips through serialiseBag, which writes only ids and quantities', () => {
    const lines: BagLine[] = [{ variantId: 'a', quantity: 3 }]
    expect(serialiseBag(lines)).toBe(enc([{ v: 'a', q: 3 }]))
    expect(parseBag(serialiseBag(lines))).toEqual(lines)
  })
})

describe('changing the bag', () => {
  it('adds a new line, and adds to the quantity of a line already there', () => {
    const one = addLine([], 'hc', 'hardcopy')
    expect(one).toEqual({ ok: true, lines: [{ variantId: 'hc', quantity: 1 }] })
    expect(addLine(one.ok ? one.lines : [], 'hc', 'hardcopy')).toEqual({ ok: true, lines: [{ variantId: 'hc', quantity: 2 }] })
  })

  it('never puts more than one copy of a PDF in the bag', () => {
    const once = addLine([], 'pdf', 'pdf')
    expect(addLine(once.ok ? once.lines : [], 'pdf', 'pdf')).toEqual({ ok: true, lines: [{ variantId: 'pdf', quantity: 1 }] })
  })

  it('caps a hard copy at 10', () => {
    expect(addLine([{ variantId: 'hc', quantity: 10 }], 'hc', 'hardcopy')).toEqual({ ok: true, lines: [{ variantId: 'hc', quantity: 10 }] })
  })

  it('says the bag is full rather than dropping a line', () => {
    const full = Array.from({ length: BAG_MAX_LINES }, (_, i) => ({ variantId: `v${i}`, quantity: 1 }))
    expect(addLine(full, 'new', 'hardcopy')).toEqual({ ok: false, error: 'full' })
  })

  it('sets a quantity within 1 to 10, and 0 removes the line', () => {
    const lines = [{ variantId: 'a', quantity: 2 }, { variantId: 'b', quantity: 1 }]
    expect(setQuantity(lines, 'a', 5)).toEqual([{ variantId: 'a', quantity: 5 }, { variantId: 'b', quantity: 1 }])
    expect(setQuantity(lines, 'a', 99)).toEqual([{ variantId: 'a', quantity: 10 }, { variantId: 'b', quantity: 1 }])
    expect(setQuantity(lines, 'a', 0)).toEqual([{ variantId: 'b', quantity: 1 }])
    expect(removeLine(lines, 'b')).toEqual([{ variantId: 'a', quantity: 2 }])
  })
})
