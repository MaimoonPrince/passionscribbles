import config from '@payload-config'
import { getPayload } from 'payload'

import { findOrderByRazorpayId, markPaidOnline } from '@/lib/orders/db'
import type { OrderStatus } from '@/lib/orders/state'
import { handleOrderStatus, type StatusOrder } from '@/lib/orders/status'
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
    findByTokenHash: async (hash) => {
      const { docs } = await payload.find({ collection: 'orders', where: { accessTokenHash: { equals: hash } }, limit: 1, depth: 0, overrideAccess: true })
      const o = docs[0]
      if (!o) return null
      return {
        id: o.id,
        code: o.code,
        status: o.status as OrderStatus,
        paymentChoice: o.paymentChoice,
        providerOrderId: o.providerOrderId ?? null,
        currency: o.currency,
        items: (o.items ?? []).map((i) => ({ title: i.title ?? '', format: i.format ?? 'hardcopy', style: i.style ?? null, quantity: i.quantity ?? 1, linePaise: i.linePaise ?? 0 })),
        subtotalPaise: o.subtotalPaise ?? 0,
        shippingPaise: o.shippingPaise ?? 0,
        totalPaise: o.totalPaise ?? 0,
      } satisfies StatusOrder
    },
    reconcile: async (order) => {
      const current = await findOrderByRazorpayId(payload, order.providerOrderId!)
      if (!current || !razorpay) return
      await reconcileOrder(current, (id) => razorpay.client.fetchOrderPayments(id), {
        fetchPayment: (id) => razorpay.client.fetchPayment(id),
        markPaid: markPaidOnline(payload),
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
