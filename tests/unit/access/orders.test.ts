import type { Access, FieldAccess } from 'payload'
import { describe, expect, it } from 'vitest'

import { noOne, ordersRead } from '@/access/orders'
import { Orders } from '@/collections/Orders'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const owner = { id: 1, role: 'owner' as const }
const editor = { id: 2, role: 'editor' as const }
const fulfilment = { id: 3, role: 'fulfilment' as const }
const everyone = [null, owner, editor, fulfilment]

// Orders hold parents' names, phones, emails and addresses (AGENTS.md: customers' data, red zone).
describe('orders access', () => {
  it('the owner and fulfilment staff can read orders', () => {
    expect(ordersRead(req(owner))).toBe(true)
    expect(ordersRead(req(fulfilment))).toBe(true)
  })

  it('editors and visitors cannot read any order', () => {
    expect(ordersRead(req(editor))).toBe(false)
    expect(ordersRead(req(null))).toBe(false)
  })

  it('the collection uses exactly these rules', () => {
    expect(Orders.access?.read).toBe(ordersRead)
    expect(Orders.access?.create).toBe(noOne)
    expect(Orders.access?.update).toBe(noOne)
    expect(Orders.access?.delete).toBe(noOne)
  })

  it.each(everyone)('nobody can create, update or delete an order through the API or admin (%o)', (user) => {
    for (const op of ['create', 'update', 'delete'] as const) {
      expect((Orders.access?.[op] as Access)(req(user))).toBe(false)
    }
  })

  it('status, amounts and the token hash cannot be written through the API even if collection access changed', () => {
    const fields = Orders.fields.flatMap((f) => ('fields' in f && !('name' in f) ? f.fields : [f]))
    for (const name of ['status', 'totalPaise', 'accessTokenHash']) {
      const field = fields.find((f) => 'name' in f && f.name === name)
      expect(field, name).toBeDefined()
      const access = (field as { access?: { create?: FieldAccess; update?: FieldAccess } }).access
      for (const user of everyone) {
        expect(access?.create?.(req(user)), `${name} create`).toBe(false)
        expect(access?.update?.(req(user)), `${name} update`).toBe(false)
      }
    }
  })

  it('the token hash is never readable through the API, not even by the owner', () => {
    const field = Orders.fields.find((f) => 'name' in f && f.name === 'accessTokenHash') as { access?: { read?: FieldAccess } }
    for (const user of everyone) expect(field.access?.read?.(req(user))).toBe(false)
  })
})

// Invoice fields (plan R6 step 4): set only inside the paid transaction, never through the API.
type AnyField = { name?: string; fields?: AnyField[]; access?: { create?: FieldAccess; update?: FieldAccess; read?: FieldAccess } }
const allFields = (fields: AnyField[]): AnyField[] => fields.flatMap((f) => (f.name ? [f] : allFields(f.fields ?? [])))

describe('invoice fields on orders', () => {
  const fields = allFields(Orders.fields as AnyField[])
  const field = (name: string) => fields.find((f) => f.name === name)

  it.each(['invoiceNumber', 'invoicedAt', 'invoiceSeller', 'invoiceTokenHash'])('%s cannot be written by anyone, even if collection access changed', (name) => {
    const access = field(name)?.access
    expect(access, name).toBeDefined()
    for (const user of everyone) {
      expect(access?.create?.(req(user))).toBe(false)
      expect(access?.update?.(req(user))).toBe(false)
    }
  })

  it('the invoice link hash is never readable through the API, not even by the owner', () => {
    for (const user of everyone) expect(field('invoiceTokenHash')?.access?.read?.(req(user))).toBe(false)
  })

  it('an invoice number can belong to one order only', () => {
    expect((field('invoiceNumber') as { unique?: boolean }).unique).toBe(true)
    expect((field('invoiceTokenHash') as { unique?: boolean }).unique).toBe(true)
  })
})
