import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { noOne } from '@/access/orders'
import { RateLimits } from '@/collections/RateLimits'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never

// Counters for the rate limiter (plan R5 step 7). Server code only: nobody reads or writes them
// through the API, and they never appear in admin.
describe('rate limits access', () => {
  it.each([null, { id: 1, role: 'owner' as const }, { id: 2, role: 'editor' as const }, { id: 3, role: 'fulfilment' as const }])(
    'nobody can read, create, update or delete counters through the API (%o)',
    (user) => {
      for (const op of ['read', 'create', 'update', 'delete'] as const) {
        expect(RateLimits.access?.[op]).toBe(noOne)
        expect((RateLimits.access?.[op] as Access)(req(user))).toBe(false)
      }
    },
  )

  it('is hidden from admin', () => {
    expect(RateLimits.admin?.hidden).toBe(true)
  })

  it('the key is unique, so the limiter can count with one atomic upsert', () => {
    const key = RateLimits.fields.find((f) => 'name' in f && f.name === 'key') as { unique?: boolean; required?: boolean }
    expect(key.unique).toBe(true)
    expect(key.required).toBe(true)
  })
})
