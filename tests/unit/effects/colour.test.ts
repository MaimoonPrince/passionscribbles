import { describe, expect, it } from 'vitest'

import { hexToUnit, token } from '@/lib/effects/colour'

describe('effect colours come from the tokens', () => {
  it('reads a hex colour as 0–1 channels', () => {
    expect(hexToUnit('#FF0080')).toEqual([1, 0, 128 / 255])
    expect(hexToUnit(' #ffffff ')).toEqual([1, 1, 1])
    expect(hexToUnit('red')).toBeNull()
    expect(hexToUnit('')).toBeNull()
  })

  it('reads a palette token from the page, with a fallback', () => {
    document.documentElement.style.setProperty('--color-sun', '#FFC928')
    expect(token('sun')).toEqual([1, 201 / 255, 40 / 255])
    expect(token('missing', [0, 0, 0])).toEqual([0, 0, 0])
  })
})
