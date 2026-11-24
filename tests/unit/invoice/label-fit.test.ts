import { describe, expect, it } from 'vitest'

import { labelFits, labelSize } from '@/lib/invoice/label-fit'

// The TO label is a fixed 88 × 76 mm box (docs/05 8.4). Long names and addresses step down to smaller
// type so the whole address fits; the PIN, phone and order code never shrink away (CSS).
describe('labelSize', () => {
  it('a usual address keeps the large courier sizes', () => {
    expect(labelSize({ name: 'Priya Raman', lines: ['No. 12, 3rd Cross Street', 'Anna Nagar West Extension', 'Chennai, Tamil Nadu'] })).toBe('normal')
  })

  it('a 5-line address (name + 4 lines) of usual length still fits at full size', () => {
    expect(labelSize({ name: 'Lakshmi Narayanan', lines: ['Flat 4B, Ganga Apartments', 'Second Main Road, Velachery', 'Chennai, Tamil Nadu'] })).toBe('normal')
  })

  it('a long address steps down', () => {
    expect(labelSize({ name: 'Venkata Subramanian Iyer', lines: ['Flat 12B, Second Floor, Lakshmi Apartments, 45/7 OMR', 'Thoraipakkam Junction, Behind the Temple', 'Kanchipuram, Tamil Nadu'] })).toBe('compact')
  })

  it('every field at its checkout maximum gets the smallest size', () => {
    expect(labelSize({ name: 'A'.repeat(80), lines: ['B'.repeat(100), 'C'.repeat(100), `${'D'.repeat(50)}, Dadra and Nagar Haveli and Daman and Diu`] })).toBe('tight')
  })
})

describe('labelFits', () => {
  it('usual and long addresses fit', () => {
    expect(labelFits({ name: 'Priya Raman', lines: ['No. 12, 3rd Cross Street', 'Chennai, Tamil Nadu'] })).toBe(true)
    expect(labelFits({ name: 'Venkata Subramanian Iyer', lines: ['Flat 12B, Second Floor, Lakshmi Apartments, 45/7 OMR', 'Thoraipakkam Junction, Behind the Temple', 'Kanchipuram, Tamil Nadu'] })).toBe(true)
  })

  it('an address that clipped even at 9 pt in the browser is reported as not fitting', () => {
    expect(
      labelFits({
        name: 'Abcdefghij Klmnopqrstu Vwxyzabcdefghijklmnop Qrstuvwxyzabcdefghijklmn',
        lines: ['Flat 12B, Second Floor, Lakshmi Apartments, 45/7 Old Mahabalipuram Road Near Signal', 'Thoraipakkam Junction, Behind Sri Venkateswara Temple, Opposite Bus Depot Gate', 'Kanchipuram District Area, Dadra and Nagar Haveli and Daman and Diu'],
      }),
    ).toBe(false)
    expect(labelFits({ name: 'A'.repeat(80), lines: ['B'.repeat(100), 'C'.repeat(100), 'D'.repeat(92)] })).toBe(false)
  })
})
