import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { noOne } from '@/access/orders'
import { InvoiceCounters } from '@/collections/InvoiceCounters'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never

// The gap-free invoice counter, one row per financial year (plan R6 step 2). Only the paid
// transaction touches it: nobody reads or writes it through the API, and it never appears in admin.
describe('invoice counters access', () => {
  it.each([null, { id: 1, role: 'owner' as const }, { id: 2, role: 'editor' as const }, { id: 3, role: 'fulfilment' as const }])(
    'nobody can read, create, update or delete a counter through the API (%o)',
    (user) => {
      for (const op of ['read', 'create', 'update', 'delete'] as const) {
        expect(InvoiceCounters.access?.[op]).toBe(noOne)
        expect((InvoiceCounters.access?.[op] as Access)(req(user))).toBe(false)
      }
    },
  )

  it('is hidden from admin', () => {
    expect(InvoiceCounters.admin?.hidden).toBe(true)
  })

  it('has one row per financial year, so the next number is one atomic upsert', () => {
    const fy = InvoiceCounters.fields.find((f) => 'name' in f && f.name === 'financialYear') as { unique?: boolean; required?: boolean }
    expect(fy.unique).toBe(true)
    expect(fy.required).toBe(true)
  })
})
