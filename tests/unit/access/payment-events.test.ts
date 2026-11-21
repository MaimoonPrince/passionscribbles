import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { noOne } from '@/access/orders'
import { paymentEventsRead } from '@/access/payment-events'
import { PaymentEvents } from '@/collections/PaymentEvents'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const owner = { id: 1, role: 'owner' as const }
const editor = { id: 2, role: 'editor' as const }
const fulfilment = { id: 3, role: 'fulfilment' as const }

// The webhook log: one row per provider event, so a replayed event is noticed and ignored.
describe('payment events access', () => {
  it('only the owner can read the log', () => {
    expect(paymentEventsRead(req(owner))).toBe(true)
    expect(paymentEventsRead(req(fulfilment))).toBe(false)
    expect(paymentEventsRead(req(editor))).toBe(false)
    expect(paymentEventsRead(req(null))).toBe(false)
  })

  it('nobody writes it through the API or admin; the webhook does, on the server', () => {
    expect(PaymentEvents.access?.read).toBe(paymentEventsRead)
    for (const op of ['create', 'update', 'delete'] as const) {
      expect(PaymentEvents.access?.[op]).toBe(noOne)
      for (const user of [null, owner, editor, fulfilment]) expect((PaymentEvents.access?.[op] as Access)(req(user))).toBe(false)
    }
  })

  it('the event ID is unique, so the database itself refuses a second copy of an event', () => {
    const eventId = PaymentEvents.fields.find((f) => 'name' in f && f.name === 'eventId') as { unique?: boolean; required?: boolean }
    expect(eventId.unique).toBe(true)
    expect(eventId.required).toBe(true)
  })
})
