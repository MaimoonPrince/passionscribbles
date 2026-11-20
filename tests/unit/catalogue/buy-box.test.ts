import { describe, expect, it } from 'vitest'

import { getCopy } from '@/content/copy'
import { batchRow, defaultChoice, formatsOf, pickVariant, stylesFor } from '@/lib/catalogue/buy-box'

const en = getCopy('en')

// The hand-lettering workbook from the flyer: one hard copy with both styles, a cheaper one-style
// hard copy in either style, and a PDF.
const variants = [
  { id: 'a', format: 'hardcopy' as const, style: 'both' as const, pricePaise: 180000 },
  { id: 'b', format: 'hardcopy' as const, style: 'straight' as const, pricePaise: 150000 },
  { id: 'c', format: 'hardcopy' as const, style: 'slanting' as const, pricePaise: 150000 },
  { id: 'd', format: 'pdf' as const, style: null, pricePaise: 129900 },
]

describe('format and style pickers', () => {
  it('offers each format once, hard copy first', () => {
    expect(formatsOf(variants)).toEqual(['hardcopy', 'pdf'])
  })

  it('offers the styles that exist for a format, and none when the format has no styles', () => {
    expect(stylesFor(variants, 'hardcopy')).toEqual(['straight', 'slanting', 'both'])
    expect(stylesFor(variants, 'pdf')).toEqual([])
  })

  it('picks the exact variant for a format and style', () => {
    expect(pickVariant(variants, 'hardcopy', 'slanting')?.id).toBe('c')
    expect(pickVariant(variants, 'pdf', null)?.id).toBe('d')
  })

  it('falls back to the first variant of the format when the style does not apply', () => {
    expect(pickVariant(variants, 'pdf', 'slanting')?.id).toBe('d')
  })

  it('starts on the first format and its first style', () => {
    expect(defaultChoice(variants)).toEqual({ format: 'hardcopy', style: 'straight' })
    expect(defaultChoice([{ id: 'x', format: 'hardcopy', style: null, pricePaise: 1 }])).toEqual({ format: 'hardcopy', style: null })
  })
})

describe('batchRow: one line per batch in the picker', () => {
  const batch = { id: 1, days: ['tue', 'thu', 'fri'] as const, startTime: '18:30', endTime: '20:00', mode: 'online' as const, startDate: '2027-01-06', seatLimit: 12, seatsTaken: 9 }

  it('shows the days, India time, mode, start date and seats left', () => {
    expect(batchRow({ ...batch, days: [...batch.days] }, 'en', en)).toEqual({
      id: 1,
      days: 'Tue · Thu · Fri',
      time: '18:30–20:00 IST',
      mode: 'Online',
      starts: 'Starts 6 Jan 2027',
      seats: '3 seats left',
      full: false,
    })
  })

  it('marks a full batch so the picker can disable it', () => {
    const row = batchRow({ ...batch, days: [...batch.days], seatsTaken: 12 }, 'en', en)
    expect(row.full).toBe(true)
    expect(row.seats).toBe('Full')
  })
})
