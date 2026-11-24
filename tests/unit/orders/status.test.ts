import { describe, expect, it, vi } from 'vitest'

import { handleOrderStatus, type StatusDeps, type StatusOrder } from '@/lib/orders/status'
import { hashToken } from '@/lib/orders/token'

const TOKEN = 'k3J9xq2N8vR4mT6pW1yZ5aB7cD0eF2gH4iJ6kL8mN0o'
const base: StatusOrder = {
  id: 42,
  code: 'PS-1042',
  status: 'pending',
  paymentChoice: 'online',
  providerOrderId: 'order_Abc',
  currency: 'INR',
  items: [{ title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 1, linePaise: 180000 }],
  subtotalPaise: 180000,
  shippingPaise: 18000,
  totalPaise: 198000,
  hasInvoice: false,
}
// What the database row also holds, which the page must never get.
const privateFields = { name: 'Priya Raman', phone: '919876543210', email: 'priya@example.com', address: { line1: 'No. 12', city: 'Chennai', pin: '600037' }, accessTokenHash: hashToken(TOKEN) }

function deps(order: StatusOrder | null = base, overrides: Partial<StatusDeps> = {}) {
  let current = order ? { ...order, ...privateFields } : null
  const d: StatusDeps = {
    rateLimit: vi.fn(async () => ({ ok: true as const })),
    findByTokenHash: vi.fn(async (hash: string) => (current && hash === hashToken(TOKEN) ? current : null)),
    keyId: 'rzp_test_abc',
    reconcile: vi.fn(async () => {}),
    startPayment: vi.fn(async () => {
      if (current) current = { ...current, providerOrderId: 'order_New' }
    }),
    ...overrides,
  }
  return d
}
const json = async (res: Response) => ({ status: res.status, body: (await res.json()) as Record<string, unknown> })

describe('POST /api/orders/status (the order page asks with its token)', () => {
  it('answers with what the order page shows, and nothing personal', async () => {
    const res = await json(await handleOrderStatus({ token: TOKEN }, deps({ ...base, status: 'paid' })))
    expect(res).toEqual({
      status: 200,
      body: {
        code: 'PS-1042',
        status: 'paid',
        paymentChoice: 'online',
        currency: 'INR',
        items: base.items,
        subtotalPaise: 180000,
        shippingPaise: 18000,
        totalPaise: 198000,
        hasInvoice: false,
        payment: null,
      },
    })
    const text = JSON.stringify(res)
    for (const secret of ['Priya', '9876543210', 'priya@example.com', 'Chennai', '600037', hashToken(TOKEN), TOKEN]) expect(text).not.toContain(secret)
  })

  it('a pending online order: asks Razorpay first (a missed verify or webhook), then offers Pay now', async () => {
    const d = deps()
    const res = await json(await handleOrderStatus({ token: TOKEN }, d))
    expect(d.reconcile).toHaveBeenCalledTimes(1)
    expect(res.body.payment).toEqual({ keyId: 'rzp_test_abc', razorpayOrderId: 'order_Abc', amount: 198000, currency: 'INR' })
  })

  it('shows the result of that check: an order Razorpay confirms is shown paid', async () => {
    let status: StatusOrder['status'] = 'pending'
    const d = deps(base, {
      findByTokenHash: vi.fn(async () => ({ ...base, ...privateFields, status })),
      reconcile: vi.fn(async () => {
        status = 'paid'
      }),
    })
    expect((await json(await handleOrderStatus({ token: TOKEN }, d))).body).toMatchObject({ status: 'paid', payment: null })
  })

  it('does not ask Razorpay about a Pay on WhatsApp order, and offers no online payment for it', async () => {
    const d = deps({ ...base, paymentChoice: 'whatsapp', providerOrderId: null })
    expect((await json(await handleOrderStatus({ token: TOKEN }, d))).body.payment).toBeNull()
    expect(d.reconcile).not.toHaveBeenCalled()
  })

  it('starts a Razorpay order only when asked to pay and none exists yet', async () => {
    const d = deps({ ...base, providerOrderId: null })
    expect((await json(await handleOrderStatus({ token: TOKEN }, d))).body.payment).toBeNull()
    expect(d.startPayment).not.toHaveBeenCalled()
    const res = await json(await handleOrderStatus({ token: TOKEN, pay: true }, d))
    expect(d.startPayment).toHaveBeenCalledTimes(1)
    expect(res.body.payment).toEqual({ keyId: 'rzp_test_abc', razorpayOrderId: 'order_New', amount: 198000, currency: 'INR' })
  })

  it('offers no online payment while Razorpay is not set up', async () => {
    const d = deps(base, { keyId: null })
    expect((await json(await handleOrderStatus({ token: TOKEN, pay: true }, d))).body.payment).toBeNull()
    expect(d.reconcile).not.toHaveBeenCalled()
  })

  it('answers 404 for an unknown token, with the same body every time', async () => {
    const res = await json(await handleOrderStatus({ token: TOKEN.replace(/^k/, 'z') }, deps()))
    expect(res).toEqual({ status: 404, body: { error: 'not_found' } })
  })

  it.each([undefined, {}, { token: 'short' }, { token: 'has spaces in it and is long enough to pass' }, { token: 'x'.repeat(101) }])('answers 400 for a malformed request (%o)', async (body) => {
    const d = deps()
    expect((await handleOrderStatus(body, d)).status).toBe(400)
    expect(d.findByTokenHash).not.toHaveBeenCalled()
  })

  it('answers 429 once the limit is reached, before looking anything up', async () => {
    const d = deps(base, { rateLimit: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 30 })) })
    expect((await handleOrderStatus({ token: TOKEN }, d)).status).toBe(429)
    expect(d.findByTokenHash).not.toHaveBeenCalled()
  })
})

describe('the order page learns whether an invoice exists, and nothing more about it', () => {
  it('says hasInvoice once the order is paid and invoiced', async () => {
    const res = await json(await handleOrderStatus({ token: TOKEN }, deps({ ...base, status: 'paid', hasInvoice: true })))
    expect(res.body.hasInvoice).toBe(true)
    expect(JSON.stringify(res.body)).not.toMatch(/PS\/\d\d-\d\d/)
  })
})
