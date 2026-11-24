import type { Access, FieldAccess } from 'payload'
import { describe, expect, it } from 'vitest'

import { Enquiries } from '@/collections/Enquiries'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const owner = { id: 1, role: 'owner' as const }
const editor = { id: 2, role: 'editor' as const }
const fulfilment = { id: 3, role: 'fulfilment' as const }
const call = (op: 'read' | 'create' | 'update' | 'delete', user: Parameters<typeof req>[0]) => (Enquiries.access?.[op] as Access)(req(user))

type AnyField = { name?: string; fields?: AnyField[]; access?: Record<string, FieldAccess> }
const allFields = (fields: AnyField[]): AnyField[] => fields.flatMap((f) => (f.name ? [f] : allFields(f.fields ?? [])))

// Enquiries hold a visitor's name, email or phone and message (plan R7 step 9): customer data.
describe('enquiries access', () => {
  it('the owner and fulfilment staff read them; editors and visitors cannot', () => {
    expect(call('read', owner)).toBe(true)
    expect(call('read', fulfilment)).toBe(true)
    expect(call('read', editor)).toBe(false)
    expect(call('read', null)).toBe(false)
  })

  it('nobody creates one through the API or admin: only the contact form does, on the server', () => {
    for (const user of [owner, editor, fulfilment, null]) expect(call('create', user)).toBe(false)
  })

  it('the owner and fulfilment staff update them (to mark them replied); only the owner deletes', () => {
    expect(call('update', owner)).toBe(true)
    expect(call('update', fulfilment)).toBe(true)
    expect(call('update', editor)).toBe(false)
    expect(call('delete', owner)).toBe(true)
    for (const user of [editor, fulfilment, null]) expect(call('delete', user)).toBe(false)
  })

  it("what the visitor sent can't be changed afterwards, by anyone", () => {
    for (const name of ['name', 'email', 'phone', 'message', 'kind', 'language']) {
      const f = allFields(Enquiries.fields as AnyField[]).find((x) => x.name === name)
      expect(f?.access?.update?.(req(owner)), name).toBe(false)
    }
  })
})
