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
  invoiceNumber: 'PS/26-27/0007',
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
    issueInvoiceLink: vi.fn(async () => 'inv_private'),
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

  it('paid online: the founder is told, and the customer gets their invoice link', async () => {
    const online = deps({ ...order, paymentChoice: 'online', language: 'en' })
    await orderNotifier(online.d).paid(42)
    expect(online.sent.map((e) => [e.to, e.subject])).toEqual([
      ['founder@example.com', 'Paid: PS-1042 · ₹1,980 · Razorpay'],
      ['priya@example.com', 'Your invoice for order PS-1042'],
    ])
  })

  it('paid by UPI (marked by the founder herself): only the customer is emailed, with their invoice link', async () => {
    const { d, sent } = deps()
    await orderNotifier(d).paid(42)
    expect(sent.map((e) => e.to)).toEqual(['priya@example.com'])
  })

  it('the invoice email carries a fresh private invoice link, made once per payment', async () => {
    const { d, sent } = deps()
    await orderNotifier(d).paid(42)
    expect(d.issueInvoiceLink).toHaveBeenCalledTimes(1)
    expect(d.issueInvoiceLink).toHaveBeenCalledWith(42)
    expect(sent[0].text).toContain('https://passionscribbles.com/ta/order/inv_private/invoice')
    expect(sent[0].text).toContain('PS/26-27/0007')
  })

  it('an order with no invoice number (paid before invoices existed) gets no invoice email and no link', async () => {
    const { d, sent } = deps({ ...order, invoiceNumber: null })
    await orderNotifier(d).paid(42)
    expect(sent).toEqual([])
    expect(d.issueInvoiceLink).not.toHaveBeenCalled()
  })

  it('if making the invoice link fails, nothing breaks: the order code is logged and staff can send it later', async () => {
    const { d, sent } = deps(order, { issueInvoiceLink: vi.fn(async () => Promise.reject(new Error('db down'))) })
    await expect(orderNotifier(d).paid(42)).resolves.toBeUndefined()
    expect(sent).toEqual([])
    expect(d.log).toHaveBeenCalledWith('[email] invoice link failed for PS-1042')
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
