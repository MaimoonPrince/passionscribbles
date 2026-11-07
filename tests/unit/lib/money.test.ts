import { describe, expect, it } from 'vitest'

import { formatInr } from '@/lib/money'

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
