// Razorpay's REST API through fetch (plan R5: no SDK for two calls). Card and UPI details never reach
// us: the buyer pays inside Razorpay Checkout, and we only create orders and look payments up.
// Docs: https://razorpay.com/docs/api/orders/create/, https://razorpay.com/docs/api/payments/fetch-with-id/
// and https://razorpay.com/docs/api/orders/fetch-payments/

const API = 'https://api.razorpay.com/v1'

export type RazorpayPayment = { id: string; order_id: string; status: string; amount: number; currency: string }
export type RazorpayClient = {
  createOrder(input: { amountPaise: number; currency: 'INR'; receipt: string; notes: { orderId: string } }): Promise<{ id: string }>
  fetchPayment(paymentId: string): Promise<RazorpayPayment | null>
  fetchOrderPayments(razorpayOrderId: string): Promise<RazorpayPayment[]>
}
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

// Keep only what reconciliation checks; Razorpay's reply also carries the payer's email and phone.
const keep = (p: RazorpayPayment): RazorpayPayment => ({ id: p.id, order_id: p.order_id, status: p.status, amount: p.amount, currency: p.currency })

export function razorpayClient(keyId: string, keySecret: string, fetchFn: FetchFn = fetch): RazorpayClient {
  const headers = {
    authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
    'content-type': 'application/json',
  }
  return {
    async createOrder({ amountPaise, currency, receipt, notes }) {
      if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Amount must be whole paise')
      const res = await fetchFn(`${API}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ amount: amountPaise, currency, receipt, notes }),
        signal: AbortSignal.timeout(10_000),
      })
      // Never put the reply body in the error: it is logged, and logs hold no provider details.
      if (!res.ok) throw new Error(`razorpay create order failed (${res.status})`)
      const { id } = (await res.json()) as { id: string }
      return { id }
    },
    async fetchPayment(paymentId) {
      if (!/^pay_[A-Za-z0-9]{1,40}$/.test(paymentId)) return null
      const res = await fetchFn(`${API}/payments/${paymentId}`, { headers, signal: AbortSignal.timeout(10_000) })
      if (res.status === 404 || res.status === 400) return null
      if (!res.ok) throw new Error(`razorpay fetch payment failed (${res.status})`)
      return keep((await res.json()) as RazorpayPayment)
    },
    // Every payment attempt on one Razorpay order: finds a capture even if no verify call or webhook came.
    async fetchOrderPayments(razorpayOrderId) {
      if (!/^order_[A-Za-z0-9]{1,40}$/.test(razorpayOrderId)) return []
      const res = await fetchFn(`${API}/orders/${razorpayOrderId}/payments`, { headers, signal: AbortSignal.timeout(10_000) })
      if (res.status === 404 || res.status === 400) return []
      if (!res.ok) throw new Error(`razorpay fetch order payments failed (${res.status})`)
      const { items } = (await res.json()) as { items: RazorpayPayment[] }
      return items.map(keep)
    },
  }
}

// CI only (plan R5 decision 3): orders get a fake id and no payment is ever found, so an order reaches
// "paid" only through a correctly signed webhook. Signature checks stay real.
const fakeClient: RazorpayClient = {
  async createOrder({ receipt }) {
    return { id: `order_fake${receipt.replace(/[^A-Za-z0-9]/g, '')}` }
  },
  async fetchPayment() {
    return null
  },
  async fetchOrderPayments() {
    return []
  },
}

type Env = Partial<Record<'RAZORPAY_KEY_ID' | 'RAZORPAY_KEY_SECRET' | 'PAYMENTS_FAKE' | 'NODE_ENV', string>>

// Pay online is offered only when this returns a client.
export function razorpayFromEnv(env: Env = process.env): { client: RazorpayClient; keyId: string } | null {
  if (env.PAYMENTS_FAKE === '1') {
    if (env.NODE_ENV === 'production' || env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')) {
      throw new Error('PAYMENTS_FAKE is for CI only: never in production or next to a live key')
    }
    return { client: fakeClient, keyId: 'rzp_test_fake' }
  }
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return null
  return { client: razorpayClient(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET), keyId: env.RAZORPAY_KEY_ID }
}
