import config from '@payload-config'
import { getPayload } from 'payload'

import { findOrderByRazorpayId, markPaidOnline } from '@/lib/orders/db'
import { resendMailer } from '@/lib/email'
import { dbNotifier, siteUrlFor } from '@/lib/orders/notify'
import { razorpayFromEnv } from '@/lib/payments/razorpay'
import { reconcilePayment } from '@/lib/payments/reconcile'
import { handleVerifyRequest } from '@/lib/payments/verify'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/payments/razorpay/verify: see src/lib/payments/verify.ts.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // answered 400
  }

  const payload = await getPayload({ config })
  const razorpay = razorpayFromEnv()
  // PAYMENTS_FAKE (CI only) has no key secret, so verify stays off there; the webhook test covers it.
  const keySecret = razorpay && process.env.PAYMENTS_FAKE !== '1' ? (process.env.RAZORPAY_KEY_SECRET ?? null) : null

  return handleVerifyRequest(body, {
    rateLimit: () =>
      limit(dbCounterStore(payload), { name: 'verify', subject: clientIp(request.headers), max: 30, windowSeconds: 600, secret: process.env.PAYLOAD_SECRET ?? '' }),
    keySecret,
    findOrder: (razorpayOrderId) => findOrderByRazorpayId(payload, razorpayOrderId),
    reconcile: (order, paymentId) =>
      reconcilePayment(order, paymentId, {
        fetchPayment: (id) => razorpay!.client.fetchPayment(id),
        markPaid: markPaidOnline(payload, dbNotifier(payload, resendMailer(), siteUrlFor(request)).paid),
        log: (message) => console.warn(message),
      }),
  })
}
