import { describe, expect, it } from 'vitest'

import { formatInr, rupeesToPaise } from '@/lib/money'

describe('formatInr', () => {
  it('shows paise as rupees with Indian grouping and no decimals for whole rupees', () => {
    expect(formatInr(180000)).toBe('₹1,800')
    expect(formatInr(12000000)).toBe('₹1,20,000')
  })

  it('keeps paise when there are any', () => {
    expect(formatInr(159950)).toBe('₹1,599.50')
  })

  it('refuses non-integer amounts (money is always whole paise)', () => {
    expect(() => formatInr(1800.5)).toThrow()
  })
})

describe('rupeesToPaise (what the founder types in admin)', () => {
  it.each([
    ['1980', 198000],
    ['1,980', 198000],
    ['₹1,980', 198000],
    [' 1980.5 ', 198050],
    ['1980.05', 198005],
    ['0.10', 10],
    ['1,20,000', 12000000],
  ])('%s → %i paise, with no floating-point rounding', (text, paise) => {
    expect(rupeesToPaise(text)).toBe(paise)
  })

  it.each(['', 'abc', '19.805', '-100', '1e3', '1980.', '.5', '12345678'])('refuses %o', (text) => {
    expect(rupeesToPaise(text)).toBeNull()
  })
})
