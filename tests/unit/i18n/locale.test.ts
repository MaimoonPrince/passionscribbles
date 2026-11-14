import { describe, expect, it } from 'vitest'

import { isLocale, LOCALES, pickLocale } from '@/lib/i18n'

describe('locales', () => {
  it('are English, Tamil and Hindi', () => {
    expect(LOCALES).toEqual(['en', 'ta', 'hi'])
    expect(isLocale('ta')).toBe(true)
    expect(isLocale('fr')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })
})

describe('pickLocale: where "/" sends a visitor (docs/05, section 6)', () => {
  it('uses the saved choice first', () => {
    expect(pickLocale('hi', 'ta-IN,ta;q=0.9')).toBe('hi')
  })

  it('then the browser language, by preference order', () => {
    expect(pickLocale(undefined, 'ta-IN,ta;q=0.9,en;q=0.8')).toBe('ta')
    expect(pickLocale(undefined, 'fr-FR,hi;q=0.7,en;q=0.9')).toBe('en')
    expect(pickLocale(undefined, 'de,hi-IN;q=0.5')).toBe('hi')
  })

  it('then English', () => {
    expect(pickLocale(undefined, null)).toBe('en')
    expect(pickLocale(undefined, 'fr,de')).toBe('en')
  })

  it('ignores a saved choice that is not a supported language', () => {
    expect(pickLocale('xx', 'ta')).toBe('ta')
  })
})
