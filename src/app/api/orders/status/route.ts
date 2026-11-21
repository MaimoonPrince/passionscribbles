import config from '@payload-config'
import { getPayload } from 'payload'

import { findOrderByRazorpayId, findOrderByTokenHash, markPaidOnline } from '@/lib/orders/db'
import { handleOrderStatus } from '@/lib/orders/status'
import { resendMailer } from '@/lib/email'
import { dbNotifier, siteUrlFor } from '@/lib/orders/notify'
import { razorpayFromEnv } from '@/lib/payments/razorpay'
import { reconcileOrder } from '@/lib/payments/reconcile'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/orders/status: see src/lib/orders/status.ts. The order page polls this while confirming.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // answered 400
  }

  const payload = await getPayload({ config })
  const razorpay = razorpayFromEnv()

  return handleOrderStatus(body, {
    rateLimit: () =>
      limit(dbCounterStore(payload), { name: 'order-status', subject: clientIp(request.headers), max: 60, windowSeconds: 600, secret: process.env.PAYLOAD_SECRET ?? '' }),
    keyId: razorpay?.keyId ?? null,
    findByTokenHash: (hash) => findOrderByTokenHash(payload, hash),
    reconcile: async (order) => {
      const current = await findOrderByRazorpayId(payload, order.providerOrderId!)
      if (!current || !razorpay) return
      await reconcileOrder(current, (id) => razorpay.client.fetchOrderPayments(id), {
        fetchPayment: (id) => razorpay.client.fetchPayment(id),
        markPaid: markPaidOnline(payload, dbNotifier(payload, resendMailer(), siteUrlFor(request)).paid),
        log: (message) => console.warn(message),
      })
    },
    // Pay now, when the checkout could not start a Razorpay order: start one for the saved total.
    startPayment: async (order) => {
      if (!razorpay) return
      const { id } = await razorpay.client.createOrder({ amountPaise: order.totalPaise, currency: 'INR', receipt: order.code, notes: { orderId: String(order.id) } })
      await payload.update({ collection: 'orders', id: order.id, data: { providerOrderId: id }, overrideAccess: true, depth: 0 })
    },
  })
}
