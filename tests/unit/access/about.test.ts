import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { About } from '@/globals/About'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never

// The About page words (plan R7 step 7): like the Home entry, staff-only in admin and the API;
// the page itself reads it on the server.
describe('about access', () => {
  it('any staff member can read it; visitors cannot through the API', () => {
    for (const role of ['owner', 'editor', 'fulfilment'] as const) expect((About.access?.read as Access)(req({ id: 1, role }))).toBe(true)
    expect((About.access?.read as Access)(req(null))).toBe(false)
  })

  it('the owner and editors change it; fulfilment staff and visitors cannot', () => {
    const update = About.access?.update as Access
    expect(update(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(update(req({ id: 2, role: 'editor' }))).toBe(true)
    expect(update(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(update(req(null))).toBe(false)
  })
})
