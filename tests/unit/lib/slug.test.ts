import { describe, expect, it } from 'vitest'

import { slugify } from '@/lib/slug'

describe('slugify', () => {
  it('makes a lowercase, hyphenated web address from a title', () => {
    expect(slugify('English Handwriting Workbook')).toBe('english-handwriting-workbook')
  })

  it('drops punctuation and squeezes spaces', () => {
    expect(slugify('  Phonics Launchpad: English Basics (92 pages)! ')).toBe('phonics-launchpad-english-basics-92-pages')
  })

  it('turns "&" into "and"', () => {
    expect(slugify('Handwriting & Hand-Lettering')).toBe('handwriting-and-hand-lettering')
  })
})
