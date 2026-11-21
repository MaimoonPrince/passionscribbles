import { describe, expect, it, vi } from 'vitest'

import { handleCheckoutRequest, type CheckoutDeps } from '@/lib/checkout/handler'
import type { CatalogueVariant } from '@/lib/checkout/price'
import type { NewOrder } from '@/lib/orders/create'
import type { RazorpayClient } from '@/lib/payments/razorpay'

const SECRET = 'test-secret-do-not-leak'
const hc: CatalogueVariant = { productId: 11, productTitle: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy', style: null, pricePaise: 180000, outOfStock: false }
const body = {
  items: [{ variantId: 'hc', quantity: 1 }],
  name: 'Priya Raman',
  phone: '9876543210',
  email: 'priya@example.com',
  address: { line1: 'No. 12, 3rd Street', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
  consent: true,
  paymentChoice: 'online',
  language: 'en',
}

function deps(overrides: Partial<CheckoutDeps> = {}) {
  const stored: NewOrder[] = []
  const client: RazorpayClient = { createOrder: vi.fn(async () => ({ id: 'order_Abc123' })), fetchPayment: vi.fn(async () => null), fetchOrderPayments: vi.fn(async () => []) }
  const d: CheckoutDeps = {
    rateLimit: vi.fn(async () => ({ ok: true as const })),
    orderDeps: {
      lookup: async (ids) => new Map(ids.filter((i) => i === 'hc').map((i) => [i, hc])),
      shipping: { indiaPaise: 18000 },
      whatsappEnabled: true,
      now: () => new Date('2026-11-21T10:00:00Z'),
      randomToken: () => 'tok_private',
      insertOrder: vi.fn(async (data: NewOrder) => {
        stored.push(data)
        return { id: 42, code: 'PS-1042' }
      }),
    },
    razorpay: { client, keyId: 'rzp_test_abc123' },
    saveProviderOrderId: vi.fn(async () => {}),
    onCreated: vi.fn(),
    log: vi.fn(),
    ...overrides,
  }
  return { d, stored, client }
}

const json = async (res: Response) => ({ status: res.status, body: (await res.json()) as Record<string, unknown> })

describe('POST /api/checkout', () => {
  it('saves the order, starts a Razorpay order for its server total, and returns only what the browser needs', async () => {
    const { d, client } = deps()
    const res = await json(await handleCheckoutRequest(body, d))
    expect(res).toEqual({
      status: 201,
      body: { code: 'PS-1042', token: 'tok_private', payment: { keyId: 'rzp_test_abc123', razorpayOrderId: 'order_Abc123', amount: 198000, currency: 'INR' } },
    })
    expect(client.createOrder).toHaveBeenCalledWith({ amountPaise: 198000, currency: 'INR', receipt: 'PS-1042', notes: { orderId: '42' } })
    expect(d.saveProviderOrderId).toHaveBeenCalledWith(42, 'order_Abc123')
  })

  it('tells the notifier once about the saved order (its id and private token), even if Razorpay then fails', async () => {
    const { d, client } = deps()
    vi.mocked(client.createOrder).mockRejectedValueOnce(new Error('down'))
    await handleCheckoutRequest(body, d)
    expect(d.onCreated).toHaveBeenCalledTimes(1)
    expect(d.onCreated).toHaveBeenCalledWith({ id: 42, token: 'tok_private' })
  })

  it('tells the notifier nothing when no order was saved', async () => {
    const { d } = deps()
    await handleCheckoutRequest({ ...body, email: 'nope' }, d)
    expect(d.onCreated).not.toHaveBeenCalled()
  })

  it('a tampered amount changes nothing: Razorpay is asked for the server total', async () => {
    const { d, client } = deps()
    await handleCheckoutRequest({ ...body, totalPaise: 100, amount: 100, items: [{ variantId: 'hc', quantity: 1, pricePaise: 1 }] }, d)
    expect(client.createOrder).toHaveBeenCalledWith(expect.objectContaining({ amountPaise: 198000 }))
  })

  it('Pay on WhatsApp saves the order and starts no payment', async () => {
    const { d, client } = deps()
    const res = await json(await handleCheckoutRequest({ ...body, paymentChoice: 'whatsapp' }, d))
    expect(res).toEqual({ status: 201, body: { code: 'PS-1042', token: 'tok_private', payment: null } })
    expect(client.createOrder).not.toHaveBeenCalled()
  })

  it('answers 429 with Retry-After once the limit is reached, before reading anything', async () => {
    const { d } = deps({ rateLimit: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 300 })) })
    const res = await handleCheckoutRequest(body, d)
    expect(res.status).toBe(429)
    expect(res.headers.get('retry-after')).toBe('300')
    expect(d.orderDeps.insertOrder).not.toHaveBeenCalled()
  })

  it('if Razorpay fails, the order stays pending and the answer is 502 with nothing leaked', async () => {
    const { d, client } = deps()
    vi.mocked(client.createOrder).mockRejectedValueOnce(new Error(`boom ${SECRET}`))
    const res = await handleCheckoutRequest(body, d)
    expect(res.status).toBe(502)
    const text = await res.text()
    expect(JSON.parse(text)).toEqual({ error: 'payment_start_failed', code: 'PS-1042', token: 'tok_private' })
    expect(text).not.toContain(SECRET)
    expect(d.saveProviderOrderId).not.toHaveBeenCalled()
    expect(d.log).toHaveBeenCalledWith('[checkout] razorpay order failed for PS-1042')
  })

  it('refuses Pay online while Razorpay is not set up', async () => {
    const { d } = deps({ razorpay: null })
    expect(await json(await handleCheckoutRequest(body, d))).toEqual({ status: 422, body: { error: 'online_unavailable' } })
  })

  it('passes on validation errors by field name only', async () => {
    const { d } = deps()
    const res = await json(await handleCheckoutRequest({ ...body, email: 'nope' }, d))
    expect(res).toEqual({ status: 400, body: { error: 'invalid_request', fields: ['email'] } })
  })

  it('never puts the key secret or any customer detail in its answer', async () => {
    const { d } = deps()
    const text = await (await handleCheckoutRequest(body, d)).text()
    for (const secret of [SECRET, 'Priya', '9876543210', 'priya@example.com', 'Chennai']) expect(text).not.toContain(secret)
  })
})
