import { z } from 'zod'

import type { ReconcileOrder, ReconcileResult } from '@/lib/payments/reconcile'
import { verifyCheckoutSignature } from '@/lib/payments/signature'
import { tooManyResponse, type LimitResult } from '@/lib/rate-limit'

// POST /api/payments/razorpay/verify (docs/02 section 10 step 4; plan R5 step 12). The browser sends
// what Razorpay Checkout gave it. A good signature only earns a server-to-server check with Razorpay;
// the order becomes paid only if that check passes (or later, by the webhook).

const VerifyRequest = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]{1,40}$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]{1,40}$/),
  razorpay_signature: z.string().regex(/^[0-9a-f]{64}$/i),
})

export type VerifyDeps = {
  rateLimit: () => Promise<LimitResult>
  keySecret: string | null // null while Razorpay is not set up
  findOrder: (razorpayOrderId: string) => Promise<ReconcileOrder | null>
  reconcile: (order: ReconcileOrder, paymentId: string) => Promise<ReconcileResult>
}

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function handleVerifyRequest(body: unknown, deps: VerifyDeps): Promise<Response> {
  const allowed = await deps.rateLimit()
  if (!allowed.ok) return tooManyResponse(allowed.retryAfterSeconds)
  if (!deps.keySecret) return reply(503, { error: 'payments_unavailable' })

  const parsed = VerifyRequest.safeParse(body)
  if (!parsed.success) return reply(400, { error: 'invalid_request' })
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data

  if (!verifyCheckoutSignature(orderId, paymentId, signature, deps.keySecret)) return reply(400, { error: 'bad_signature' })

  const order = await deps.findOrder(orderId)
  if (!order) return reply(404, { error: 'unknown_order' })

  const result = await deps.reconcile(order, paymentId)
  return reply(200, { paid: result === 'paid' || (result === 'already' && order.status !== 'pending') })
}
