import { describe, expect, it } from 'vitest'

import { homeRead, homeUpdate } from '@/access/home'
import { validateSiteLink } from '@/lib/home'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('Home access', () => {
  it('owners and editors write the home page words; fulfilment and visitors cannot', () => {
    expect(homeUpdate(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(homeUpdate(req({ id: 2, role: 'editor' }))).toBe(true)
    expect(homeUpdate(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(homeUpdate(req(null))).toBe(false)
  })

  it('the admin entry is staff-only; the home page reads it on the server', () => {
    expect(homeRead(req({ id: 3, role: 'fulfilment' }))).toBe(true)
    expect(homeRead(req(null))).toBe(false)
  })
})

describe('validateSiteLink (buttons on the home page stay on this site)', () => {
  it.each(['/workbooks', '/courses/phonics-launchpad', ''])('accepts %s', (v) => expect(validateSiteLink(v)).toBe(true))

  it.each(['https://evil.example', '//evil.example', 'javascript:alert(1)', 'workbooks'])('refuses %s', (v) =>
    expect(validateSiteLink(v)).toBe('A page on this site, starting with /, e.g. /workbooks'),
  )
})
