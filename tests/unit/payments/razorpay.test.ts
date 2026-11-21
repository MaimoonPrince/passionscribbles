import { describe, expect, it, vi } from 'vitest'

import { razorpayClient, razorpayFromEnv } from '@/lib/payments/razorpay'

const KEY_ID = 'rzp_test_abc123'
const SECRET = 'test-secret-do-not-leak'

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('razorpayClient (the REST API through fetch, no SDK)', () => {
  it('creates an order in paise with Basic auth, the code as receipt and our order id in notes', async () => {
    const fetchFn = vi.fn(async () => reply(200, { id: 'order_Abc123', amount: 378000, currency: 'INR' }))
    const rz = razorpayClient(KEY_ID, SECRET, fetchFn)
    expect(await rz.createOrder({ amountPaise: 378000, currency: 'INR', receipt: 'PS-1042', notes: { orderId: '42' } })).toEqual({ id: 'order_Abc123' })

    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.razorpay.com/v1/orders')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from(`${KEY_ID}:${SECRET}`).toString('base64')}`)
    expect(JSON.parse(String(init.body))).toEqual({ amount: 378000, currency: 'INR', receipt: 'PS-1042', notes: { orderId: '42' } })
  })

  it('refuses to send an amount that is not whole paise', async () => {
    const fetchFn = vi.fn()
    const rz = razorpayClient(KEY_ID, SECRET, fetchFn)
    await expect(rz.createOrder({ amountPaise: 3780.5, currency: 'INR', receipt: 'PS-1', notes: { orderId: '1' } })).rejects.toThrow(/whole paise/)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('throws on an error reply, without the secret or the reply body in the message', async () => {
    const rz = razorpayClient(KEY_ID, SECRET, vi.fn(async () => reply(401, { error: { description: `bad key ${SECRET}` } })))
    const err = await rz.createOrder({ amountPaise: 100, currency: 'INR', receipt: 'PS-1', notes: { orderId: '1' } }).catch((e: Error) => e)
    expect(err).toBeInstanceOf(Error)
    expect((err as Error).message).toBe('razorpay create order failed (401)')
  })

  it('fetches a payment, and answers null for one that does not exist', async () => {
    const payment = { id: 'pay_X1', order_id: 'order_Abc123', status: 'captured', amount: 378000, currency: 'INR' }
    const fetchFn = vi.fn(async (url: string) => (url.endsWith('pay_X1') ? reply(200, { ...payment, email: 'p@example.com' }) : reply(404, {})))
    const rz = razorpayClient(KEY_ID, SECRET, fetchFn)
    expect(await rz.fetchPayment('pay_X1')).toEqual(payment) // only the fields we use, no personal data
    expect(await rz.fetchPayment('pay_Missing')).toBeNull()
  })

  it.each(['', 'order_X', 'pay_../../orders', 'pay_a b'])('does not call Razorpay for a malformed payment id (%s)', async (id) => {
    const fetchFn = vi.fn()
    expect(await razorpayClient(KEY_ID, SECRET, fetchFn).fetchPayment(id)).toBeNull()
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('razorpayClient.fetchOrderPayments', () => {
  it('lists the payments on a Razorpay order, keeping only the fields we check', async () => {
    const fetchFn = vi.fn(async () =>
      reply(200, { entity: 'collection', count: 2, items: [
        { id: 'pay_A', order_id: 'order_Abc', status: 'failed', amount: 378000, currency: 'INR', email: 'p@example.com' },
        { id: 'pay_B', order_id: 'order_Abc', status: 'captured', amount: 378000, currency: 'INR', contact: '+919876543210' },
      ] }),
    )
    const rz = razorpayClient(KEY_ID, SECRET, fetchFn)
    expect(await rz.fetchOrderPayments('order_Abc')).toEqual([
      { id: 'pay_A', order_id: 'order_Abc', status: 'failed', amount: 378000, currency: 'INR' },
      { id: 'pay_B', order_id: 'order_Abc', status: 'captured', amount: 378000, currency: 'INR' },
    ])
    expect((fetchFn.mock.calls[0] as unknown as [string])[0]).toBe('https://api.razorpay.com/v1/orders/order_Abc/payments')
  })

  it('answers an empty list for an unknown or malformed Razorpay order, without calling Razorpay for a malformed one', async () => {
    expect(await razorpayClient(KEY_ID, SECRET, vi.fn(async () => reply(404, {}))).fetchOrderPayments('order_Missing')).toEqual([])
    const fetchFn = vi.fn()
    expect(await razorpayClient(KEY_ID, SECRET, fetchFn).fetchOrderPayments('order_../x')).toEqual([])
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('razorpayFromEnv', () => {
  it('is off when the keys are missing', () => {
    expect(razorpayFromEnv({ NODE_ENV: 'production' })).toBeNull()
    expect(razorpayFromEnv({ RAZORPAY_KEY_ID: KEY_ID })).toBeNull()
  })

  it('uses the real API when both keys are set', () => {
    expect(razorpayFromEnv({ RAZORPAY_KEY_ID: KEY_ID, RAZORPAY_KEY_SECRET: SECRET })?.keyId).toBe(KEY_ID)
  })

  it('uses the fake client only when PAYMENTS_FAKE=1, for CI', async () => {
    const fake = razorpayFromEnv({ PAYMENTS_FAKE: '1', NODE_ENV: 'development' })
    expect(fake?.keyId).toBe('rzp_test_fake')
    expect(await fake?.client.createOrder({ amountPaise: 100, currency: 'INR', receipt: 'PS-1001', notes: { orderId: '1' } })).toEqual({ id: 'order_fakePS1001' })
    expect(await fake?.client.fetchPayment('pay_anything')).toBeNull()
    expect(await fake?.client.fetchOrderPayments('order_fakePS1001')).toEqual([])
  })

  it('refuses the fake client in production', () => {
    expect(() => razorpayFromEnv({ PAYMENTS_FAKE: '1', NODE_ENV: 'production' })).toThrow(/PAYMENTS_FAKE/)
  })

  it('refuses the fake client next to a live key', () => {
    expect(() => razorpayFromEnv({ PAYMENTS_FAKE: '1', NODE_ENV: 'development', RAZORPAY_KEY_ID: 'rzp_live_xyz', RAZORPAY_KEY_SECRET: 's' })).toThrow(/PAYMENTS_FAKE/)
  })
})
