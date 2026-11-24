import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { PAGE_SLUGS, Pages } from '@/collections/Pages'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const call = (op: 'read' | 'create' | 'update' | 'delete', user: { id: number; role: Role } | null) => (Pages.access?.[op] as Access)(req(user))

// Policy pages and the sister brands' one sentence (docs/05 6.3; docs/06 step 11; plan R7 step 1).
describe('pages access', () => {
  it('visitors read only published pages', () => {
    expect(call('read', null)).toEqual({ published: { equals: true } })
  })

  it('any staff member reads every page', () => {
    for (const role of ['owner', 'editor', 'fulfilment'] as const) expect(call('read', { id: 1, role })).toBe(true)
  })

  it('the owner and editors write pages; fulfilment staff and visitors cannot', () => {
    for (const op of ['create', 'update', 'delete'] as const) {
      expect(call(op, { id: 1, role: 'owner' })).toBe(true)
      expect(call(op, { id: 2, role: 'editor' })).toBe(true)
      expect(call(op, { id: 3, role: 'fulfilment' })).toBe(false)
      expect(call(op, null)).toBe(false)
    }
  })

  it('a page is one of the fixed addresses, each used once', () => {
    expect(PAGE_SLUGS).toEqual(['shipping', 'refunds', 'privacy', 'terms', 'mp-tutoring-academy', 'modern-kannamma'])
    const slug = Pages.fields.find((f) => 'name' in f && f.name === 'slug') as { unique?: boolean; type?: string }
    expect(slug.type).toBe('select')
    expect(slug.unique).toBe(true)
  })
})
