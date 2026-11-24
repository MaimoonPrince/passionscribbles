import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { Posts } from '@/collections/Posts'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const call = (op: 'read' | 'create' | 'update' | 'delete', user: { id: number; role: Role } | null) => (Posts.access?.[op] as Access)(req(user))

// Blog posts (plan R7 step 8).
describe('posts access', () => {
  it('visitors read only published posts; staff read all', () => {
    expect(call('read', null)).toEqual({ published: { equals: true } })
    for (const role of ['owner', 'editor', 'fulfilment'] as const) expect(call('read', { id: 1, role })).toBe(true)
  })

  it('the owner and editors write posts; fulfilment staff and visitors cannot', () => {
    for (const op of ['create', 'update', 'delete'] as const) {
      expect(call(op, { id: 1, role: 'owner' })).toBe(true)
      expect(call(op, { id: 2, role: 'editor' })).toBe(true)
      expect(call(op, { id: 3, role: 'fulfilment' })).toBe(false)
      expect(call(op, null)).toBe(false)
    }
  })
})
