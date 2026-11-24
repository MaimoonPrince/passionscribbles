import { describe, expect, it } from 'vitest'

import { amountInWords } from '@/lib/invoice/words'

// The "total in words" line on the invoice, in the Indian system (lakh, crore).
describe('amountInWords', () => {
  it.each([
    [378000, 'Rupees three thousand seven hundred and eighty only'],
    [0, 'Rupees zero only'],
    [100, 'Rupees one only'],
    [1100, 'Rupees eleven only'],
    [10000, 'Rupees one hundred only'],
    [10100, 'Rupees one hundred and one only'],
    [180000, 'Rupees one thousand eight hundred only'],
    [1000000, 'Rupees ten thousand only'],
    [10000000, 'Rupees one lakh only'],
    [12345600, 'Rupees one lakh twenty-three thousand four hundred and fifty-six only'],
    [999999900, 'Rupees ninety-nine lakh ninety-nine thousand nine hundred and ninety-nine only'],
    [1000000000, 'Rupees one crore only'],
    [50000000000, 'Rupees fifty crore only'],
    [500000000000, 'Rupees five hundred crore only'],
    [123456789000, 'Rupees one hundred and twenty-three crore forty-five lakh sixty-seven thousand eight hundred and ninety only'],
    [159950, 'Rupees one thousand five hundred and ninety-nine and fifty paise only'],
    [5, 'Rupees zero and five paise only'],
  ])('%i paise → %s', (paise, words) => {
    expect(amountInWords(paise)).toBe(words)
  })

  it.each([10.5, -100, Number.NaN, Number.MAX_SAFE_INTEGER + 2])('refuses %s', (paise) => {
    expect(() => amountInWords(paise)).toThrow()
  })
})
