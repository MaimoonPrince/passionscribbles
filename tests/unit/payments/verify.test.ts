import { describe, expect, it, vi } from 'vitest'

import type { ReconcileOrder } from '@/lib/payments/reconcile'
import { handleVerifyRequest, type VerifyDeps } from '@/lib/payments/verify'

// The vector from signature.test.ts (worked out with openssl).
const KEY_SECRET = 'test_key_secret'
const good = {
  razorpay_order_id: 'order_IluGWxBm9U8zJ8',
  razorpay_payment_id: 'pay_IluGWxBm9U8zJ9',
  razorpay_signature: '1b7c366b19bc8f59686e3c092e1fc541be2a084e631d3645e93eb32bcaf9f8ea',
}
const order: ReconcileOrder = { id: 42, code: 'PS-1042', status: 'pending', totalPaise: 198000, currency: 'INR', providerOrderId: good.razorpay_order_id }

function deps(overrides: Partial<VerifyDeps> = {}) {
  const d: VerifyDeps = {
    rateLimit: vi.fn(async () => ({ ok: true as const })),
    keySecret: KEY_SECRET,
    findOrder: vi.fn(async (id: string) => (id === good.razorpay_order_id ? order : null)),
    reconcile: vi.fn(async () => 'paid' as const),
    ...overrides,
  }
  return d
}
const json = async (res: Response) => ({ status: res.status, body: await res.json() })

describe('POST /api/payments/razorpay/verify', () => {
  it('checks the signature, then asks Razorpay itself before anything is marked paid', async () => {
    const d = deps()
    expect(await json(await handleVerifyRequest(good, d))).toEqual({ status: 200, body: { paid: true } })
    expect(d.reconcile).toHaveBeenCalledWith(order, good.razorpay_payment_id)
  })

  it('a valid signature alone does not make the order paid: if Razorpay says not captured, it stays pending', async () => {
    const d = deps({ reconcile: vi.fn(async () => 'not_captured' as const) })
    expect(await json(await handleVerifyRequest(good, d))).toEqual({ status: 200, body: { paid: false } })
  })

  it('an order the webhook already marked paid answers paid', async () => {
    const d = deps({ reconcile: vi.fn(async () => 'already' as const), findOrder: vi.fn(async () => ({ ...order, status: 'paid' as const })) })
    expect(await json(await handleVerifyRequest(good, d))).toEqual({ status: 200, body: { paid: true } })
  })

  it('refuses a bad signature without asking Razorpay or touching the order', async () => {
    const d = deps()
    const res = await json(await handleVerifyRequest({ ...good, razorpay_signature: good.razorpay_signature.replace(/^1/, '2') }, d))
    expect(res).toEqual({ status: 400, body: { error: 'bad_signature' } })
    expect(d.findOrder).not.toHaveBeenCalled()
    expect(d.reconcile).not.toHaveBeenCalled()
  })

  it.each([
    ['missing fields', {}],
    ['a malformed order id', { ...good, razorpay_order_id: "order_'; drop" }],
    ['a malformed payment id', { ...good, razorpay_payment_id: 'payment_1' }],
    ['a short signature', { ...good, razorpay_signature: 'abc' }],
    ['not an object', 'hello'],
  ])('refuses %s with 400', async (_name, body) => {
    const d = deps()
    expect(await json(await handleVerifyRequest(body, d))).toEqual({ status: 400, body: { error: 'invalid_request' } })
    expect(d.reconcile).not.toHaveBeenCalled()
  })

  it('answers 404 for a Razorpay order that is not ours', async () => {
    const d = deps({ findOrder: vi.fn(async () => null) })
    expect(await json(await handleVerifyRequest(good, d))).toEqual({ status: 404, body: { error: 'unknown_order' } })
  })

  it('answers 429 once the limit is reached', async () => {
    const d = deps({ rateLimit: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 60 })) })
    expect((await handleVerifyRequest(good, d)).status).toBe(429)
    expect(d.reconcile).not.toHaveBeenCalled()
  })

  it('answers 503 while Razorpay is not set up', async () => {
    const d = deps({ keySecret: null })
    expect((await handleVerifyRequest(good, d)).status).toBe(503)
  })
})
