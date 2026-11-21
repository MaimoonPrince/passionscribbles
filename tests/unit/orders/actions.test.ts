import { describe, expect, it, vi } from 'vitest'

import { runOrderAction, type ActionDeps, type ActionOrder } from '@/lib/orders/actions'
import { isSameOrigin } from '@/lib/orders/endpoints'

type Role = 'owner' | 'editor' | 'fulfilment'
const owner = { id: 1, role: 'owner' as Role }
const editor = { id: 2, role: 'editor' as Role }
const fulfilment = { id: 3, role: 'fulfilment' as Role }
const at = new Date('2026-11-21T10:00:00Z')

const whatsappPending: ActionOrder = { id: 42, code: 'PS-1042', status: 'pending', paymentChoice: 'whatsapp', totalPaise: 198000, hasHardCopy: true }

function deps(order: ActionOrder | null = whatsappPending, overrides: Partial<ActionDeps> = {}) {
  const d: ActionDeps = {
    user: owner,
    sameOrigin: true,
    now: () => at,
    findOrder: vi.fn(async () => order),
    apply: vi.fn(async () => ({ ok: true as const })),
    onPaid: vi.fn(async () => {}),
    ...overrides,
  }
  return d
}

describe('Mark as paid (UPI) (docs/05 8.3)', () => {
  const body = { upiReference: '432198765012', amountReceivedPaise: 198000 }

  it.each([owner, fulfilment])('the %o marks a WhatsApp order paid when the amount equals the total', async (user) => {
    const d = deps(whatsappPending, { user })
    expect(await runOrderAction('mark-paid-upi', 42, body, d)).toEqual({ status: 200, body: { status: 'paid' } })
    expect(d.apply).toHaveBeenCalledWith(
      42,
      'pending',
      'paid',
      { by: user.id, reason: 'marked paid (UPI)' },
      { upiReference: '432198765012', amountReceivedPaise: 198000, paidAt: at.toISOString() },
      d.onPaid,
    )
  })

  it('refuses an amount that is not the order total, and changes nothing', async () => {
    for (const amountReceivedPaise of [197999, 198001, 0]) {
      const d = deps()
      expect(await runOrderAction('mark-paid-upi', 42, { ...body, amountReceivedPaise }, d)).toEqual({ status: 422, body: { error: 'amount_mismatch' } })
      expect(d.apply).not.toHaveBeenCalled()
    }
  })

  it.each([
    ['an editor', editor],
    ['someone not logged in', null],
  ])('refuses %s', async (_name, user) => {
    const d = deps(whatsappPending, { user })
    expect(await runOrderAction('mark-paid-upi', 42, body, d)).toEqual({ status: 403, body: { error: 'forbidden' } })
    expect(d.findOrder).not.toHaveBeenCalled()
  })

  it('refuses an online order (Razorpay marks those paid)', async () => {
    const d = deps({ ...whatsappPending, paymentChoice: 'online' })
    expect(await runOrderAction('mark-paid-upi', 42, body, d)).toEqual({ status: 409, body: { error: 'not_whatsapp_order' } })
  })

  it.each(['paid', 'shipped', 'cancelled'] as const)('refuses an order that is %s, not pending', async (status) => {
    const d = deps({ ...whatsappPending, status })
    expect(await runOrderAction('mark-paid-upi', 42, body, d)).toEqual({ status: 409, body: { error: 'wrong_status' } })
    expect(d.apply).not.toHaveBeenCalled()
  })

  it('answers 409 when someone else changed the order first', async () => {
    const d = deps(whatsappPending, { apply: vi.fn(async () => ({ ok: false as const, error: 'stale' as const })) })
    expect(await runOrderAction('mark-paid-upi', 42, body, d)).toEqual({ status: 409, body: { error: 'stale' } })
  })

  it.each([
    ['no reference', { amountReceivedPaise: 198000 }],
    ['a short reference', { upiReference: '123', amountReceivedPaise: 198000 }],
    ['a reference with spaces', { upiReference: '4321 9876 5012', amountReceivedPaise: 198000 }],
    ['an amount in rupees with paise as a fraction', { upiReference: '432198765012', amountReceivedPaise: 1980.5 }],
    ['an amount as text', { upiReference: '432198765012', amountReceivedPaise: '198000' }],
  ])('refuses %s with 400', async (_name, b) => {
    const d = deps()
    expect((await runOrderAction('mark-paid-upi', 42, b, d)).status).toBe(400)
    expect(d.apply).not.toHaveBeenCalled()
  })
})

describe('Mark as shipped and delivered', () => {
  const paid: ActionOrder = { ...whatsappPending, status: 'paid' }
  const shipBody = { courier: 'India Post', trackingNumber: 'EM123456789IN' }

  it('fulfilment marks a paid hard-copy order shipped, with courier and tracking number', async () => {
    const d = deps(paid, { user: fulfilment })
    expect(await runOrderAction('mark-shipped', 42, shipBody, d)).toEqual({ status: 200, body: { status: 'shipped' } })
    expect(d.apply).toHaveBeenCalledWith(42, 'paid', 'shipped', { by: 3, reason: 'marked shipped' }, { courier: 'India Post', trackingNumber: 'EM123456789IN', shippedAt: at.toISOString() }, undefined)
  })

  it('refuses a PDF-only order (nothing to post)', async () => {
    expect(await runOrderAction('mark-shipped', 42, shipBody, deps({ ...paid, hasHardCopy: false }))).toEqual({ status: 409, body: { error: 'no_hard_copy' } })
  })

  it('refuses an order that is not paid yet', async () => {
    expect(await runOrderAction('mark-shipped', 42, shipBody, deps(whatsappPending))).toEqual({ status: 409, body: { error: 'wrong_status' } })
  })

  it.each([{ courier: 'India Post' }, { trackingNumber: 'EM1' }, { courier: '', trackingNumber: 'EM123456789IN' }])('refuses missing shipping details (%o)', async (b) => {
    expect((await runOrderAction('mark-shipped', 42, b, deps(paid))).status).toBe(400)
  })

  it('an editor cannot mark shipped', async () => {
    expect((await runOrderAction('mark-shipped', 42, shipBody, deps(paid, { user: editor }))).status).toBe(403)
  })

  it('marks a shipped order delivered, and refuses one that was not shipped', async () => {
    const d = deps({ ...paid, status: 'shipped' }, { user: fulfilment })
    expect(await runOrderAction('mark-delivered', 42, {}, d)).toEqual({ status: 200, body: { status: 'delivered' } })
    expect(d.apply).toHaveBeenCalledWith(42, 'shipped', 'delivered', { by: 3, reason: 'marked delivered' }, { deliveredAt: at.toISOString() }, undefined)
    expect((await runOrderAction('mark-delivered', 42, {}, deps(paid))).status).toBe(409)
  })
})

describe('Cancel', () => {
  it('the owner cancels a pending order', async () => {
    const d = deps()
    expect(await runOrderAction('cancel', 42, { reason: 'Customer asked' }, d)).toEqual({ status: 200, body: { status: 'cancelled' } })
    expect(d.apply).toHaveBeenCalledWith(42, 'pending', 'cancelled', { by: 1, reason: 'cancelled: Customer asked' }, {}, undefined)
  })

  it('fulfilment staff cannot cancel', async () => {
    expect((await runOrderAction('cancel', 42, {}, deps(whatsappPending, { user: fulfilment }))).status).toBe(403)
  })

  it('a paid order cannot be cancelled here (refunds happen in the Razorpay dashboard)', async () => {
    expect((await runOrderAction('cancel', 42, {}, deps({ ...whatsappPending, status: 'paid' }))).status).toBe(409)
  })
})

describe('every action', () => {
  it('refuses a request from another site', async () => {
    const d = deps(whatsappPending, { sameOrigin: false })
    expect(await runOrderAction('cancel', 42, {}, d)).toEqual({ status: 403, body: { error: 'forbidden' } })
  })

  it('answers 404 for an order that does not exist', async () => {
    expect(await runOrderAction('cancel', 999, {}, deps(null))).toEqual({ status: 404, body: { error: 'not_found' } })
  })
})

describe('isSameOrigin', () => {
  const h = (init: Record<string, string>) => new Headers(init)
  it('accepts our own admin pages and requests without Origin (not a browser)', () => {
    expect(isSameOrigin(h({ origin: 'https://passionscribbles.com', host: 'passionscribbles.com' }))).toBe(true)
    expect(isSameOrigin(h({ host: 'passionscribbles.com' }))).toBe(true)
  })
  it('refuses another site, or a malformed Origin', () => {
    expect(isSameOrigin(h({ origin: 'https://evil.example', host: 'passionscribbles.com' }))).toBe(false)
    expect(isSameOrigin(h({ origin: 'null', host: 'passionscribbles.com' }))).toBe(false)
  })
})
