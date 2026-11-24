import { describe, expect, it } from 'vitest'

import { formatDateIn, isBlank, pickLocalized } from '@/lib/content/localize'

// Content in the visitor's language, falling back to English, and saying which one it is, so the page
// can mark English text with lang="en" on a Tamil or Hindi page (docs/05 R7; plan R7 step 2).
const rich = (...texts: string[]) => ({ root: { type: 'root', children: texts.map((text) => ({ type: 'paragraph', children: text ? [{ type: 'text', text }] : [] })) } })

describe('pickLocalized', () => {
  it('uses the visitor language when it has text', () => {
    expect(pickLocalized('ta', 'தனியுரிமை', 'Privacy')).toEqual({ value: 'தனியுரிமை', lang: 'ta' })
  })

  it('falls back to English, marked as English', () => {
    expect(pickLocalized('hi', '', 'Privacy')).toEqual({ value: 'Privacy', lang: 'en' })
    expect(pickLocalized('hi', null, 'Privacy')).toEqual({ value: 'Privacy', lang: 'en' })
    expect(pickLocalized('ta', '   ', 'Privacy')).toEqual({ value: 'Privacy', lang: 'en' })
  })

  it('an English page is simply English', () => {
    expect(pickLocalized('en', 'Privacy', 'Privacy')).toEqual({ value: 'Privacy', lang: 'en' })
  })

  it('nothing in either language: null, so the page can show its placeholder', () => {
    expect(pickLocalized('ta', null, '')).toBeNull()
    expect(pickLocalized('en', undefined, undefined)).toBeNull()
  })

  it('treats rich text with no words as empty', () => {
    expect(pickLocalized('ta', rich('', ''), rich('We post within 3 days.'))).toEqual({ value: rich('We post within 3 days.'), lang: 'en' })
  })
})

describe('isBlank', () => {
  it.each([
    [null, true],
    [undefined, true],
    ['', true],
    ['  ', true],
    ['text', false],
    [rich(), true],
    [rich('', ' '), true],
    [rich('', 'Hello'), false],
    [0, false],
  ])('%j → %s', (value, blank) => {
    expect(isBlank(value)).toBe(blank)
  })
})

describe('formatDateIn', () => {
  it('shows the date in India, in the page language', () => {
    expect(formatDateIn('en', '2026-11-23T20:00:00Z')).toBe('24 November 2026')
    expect(formatDateIn('ta', '2026-11-24T06:00:00Z')).toContain('2026')
  })
})
