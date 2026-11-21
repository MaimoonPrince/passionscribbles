import { describe, expect, it, vi } from 'vitest'

import type { Email } from '@/lib/email'
import type { EmailOrder } from '@/lib/orders/emails'
import { orderNotifier, type NotifyDeps } from '@/lib/orders/notify'

const order: EmailOrder = {
  id: 42,
  code: 'PS-1042',
  paymentChoice: 'whatsapp',
  language: 'ta',
  items: [{ title: 'English Handwriting Workbook', format: 'hardcopy', style: null, quantity: 1 }],
  totalPaise: 198000,
  email: 'priya@example.com',
  courier: 'India Post',
  trackingNumber: 'EM123456789IN',
}

function deps(o: EmailOrder | null = order, overrides: Partial<NotifyDeps> = {}) {
  const sent: Email[] = []
  const d: NotifyDeps = {
    loadOrder: vi.fn(async () => o),
    alertEmail: vi.fn(async () => 'founder@example.com'),
    mailer: vi.fn(async (e: Email) => {
      sent.push(e)
    }),
    siteUrl: 'https://passionscribbles.com',
    log: vi.fn(),
    ...overrides,
  }
  return { d, sent }
}

describe('orderNotifier: who is told what, and when', () => {
  it('a new order: the founder gets an alert, the customer gets the private link in their language', async () => {
    const { d, sent } = deps()
    await orderNotifier(d).newOrder(42, 'tok_private')
    expect(sent.map((e) => e.to)).toEqual(['founder@example.com', 'priya@example.com'])
    expect(sent[1].text).toContain('https://passionscribbles.com/ta/order/tok_private')
  })

  it('no alert address in Settings: only the customer is emailed', async () => {
    const { d, sent } = deps(order, { alertEmail: vi.fn(async () => null) })
    await orderNotifier(d).newOrder(42, 'tok_private')
    expect(sent.map((e) => e.to)).toEqual(['priya@example.com'])
  })

  it('paid online: the founder is told; a UPI payment she marked herself sends nothing', async () => {
    const online = deps({ ...order, paymentChoice: 'online' })
    await orderNotifier(online.d).paid(42)
    expect(online.sent.map((e) => e.subject)).toEqual(['Paid: PS-1042 · ₹1,980 · Razorpay'])

    const upi = deps()
    await orderNotifier(upi.d).paid(42)
    expect(upi.sent).toEqual([])
  })

  it('shipped: the customer gets the courier and tracking number', async () => {
    const { d, sent } = deps()
    await orderNotifier(d).shipped(42)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe('priya@example.com')
    expect(sent[0].text).toContain('EM123456789IN')
  })

  it('a failed email never breaks the order: it is logged with the order code only', async () => {
    const { d } = deps(order, { mailer: vi.fn(async () => Promise.reject(new Error('email send failed (500)'))) })
    await expect(orderNotifier(d).newOrder(42, 'tok_private')).resolves.toBeUndefined()
    expect(d.log).toHaveBeenCalledWith('[email] failed for PS-1042')
    expect(JSON.stringify(vi.mocked(d.log).mock.calls)).not.toContain('priya@example.com')
  })

  it('does nothing for an order that is not found', async () => {
    const { d, sent } = deps(null)
    await orderNotifier(d).newOrder(42, 'tok_private')
    await orderNotifier(d).paid(42)
    await orderNotifier(d).shipped(42)
    expect(sent).toEqual([])
  })
})
