import { describe, expect, it } from 'vitest'

import { financialYear, formatInvoiceAmount, formatInvoiceDate, formatInvoiceNumber, formatLabelPhone, INVOICE_PREFIX } from '@/lib/invoice/format'

// Invoice numbers run per Indian financial year (April to March), counted in India's time zone.
describe('financialYear', () => {
  it.each([
    ['2026-11-24T06:00:00Z', '26-27'],
    ['2027-03-31T18:29:59Z', '26-27'], // 31 Mar 23:59:59 IST
    ['2027-03-31T18:30:00Z', '27-28'], // 1 Apr 00:00 IST
    ['2027-03-31T20:00:00Z', '27-28'], // still 31 Mar in UTC, already 1 Apr in India
    ['2026-04-01T00:00:00Z', '26-27'],
    ['2026-03-31T12:00:00Z', '25-26'],
    ['2099-06-01T00:00:00Z', '99-00'],
  ])('%s is in FY %s', (iso, fy) => {
    expect(financialYear(new Date(iso))).toBe(fy)
  })
})

describe('formatInvoiceNumber', () => {
  it('pads the counter to four digits', () => {
    expect(formatInvoiceNumber(INVOICE_PREFIX, '26-27', 1)).toBe('PS/26-27/0001')
    expect(formatInvoiceNumber('PS', '26-27', 42)).toBe('PS/26-27/0042')
  })

  it('grows past 9999 instead of wrapping', () => {
    expect(formatInvoiceNumber('PS', '26-27', 12345)).toBe('PS/26-27/12345')
  })

  it.each([0, -1, 1.5, Number.NaN])('refuses %s as a counter', (n) => {
    expect(() => formatInvoiceNumber('PS', '26-27', n)).toThrow()
  })
})

describe('formatInvoiceDate', () => {
  it('shows the date in India', () => {
    expect(formatInvoiceDate(new Date('2026-11-14T06:00:00Z'))).toBe('14 Nov 2026')
    expect(formatInvoiceDate(new Date('2027-03-31T20:00:00Z'))).toBe('1 Apr 2027')
  })
})

describe('formatInvoiceAmount', () => {
  it('always shows two decimals, with Indian grouping', () => {
    expect(formatInvoiceAmount(180000)).toBe('₹1,800.00')
    expect(formatInvoiceAmount(12000000)).toBe('₹1,20,000.00')
    expect(formatInvoiceAmount(159950)).toBe('₹1,599.50')
    expect(formatInvoiceAmount(0)).toBe('₹0.00')
  })

  it('refuses amounts that are not whole paise', () => {
    expect(() => formatInvoiceAmount(10.5)).toThrow()
  })
})

describe('formatLabelPhone', () => {
  it.each([
    ['919876543210', '+91 98765 43210'],
    ['971501234567', '+971501234567'],
    [null, ''],
    ['', ''],
  ])('%s → %s', (digits, shown) => {
    expect(formatLabelPhone(digits)).toBe(shown)
  })
})
