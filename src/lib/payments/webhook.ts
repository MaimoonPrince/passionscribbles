import { z } from 'zod'

import type { OrderStatus, TransitionResult } from '@/lib/orders/state'
import type { ReconcileOrder } from '@/lib/payments/reconcile'
import { verifyWebhookSignature } from '@/lib/payments/signature'

// POST /api/webhooks/razorpay: the final word on payment (docs/01 security plan 1; plan R5 step 13).
// Checks the signature on the raw body, processes each event ID at most once (the PaymentEvents row
// is written in the same transaction as the order change), and checks amount and currency before
// anything is marked paid. Logs hold the event ID, type, order code and result only.

export type EventResult = 'processed' | 'amount_mismatch' | 'unknown_order' | 'ignored'

// Everything here runs inside the event's one transaction.
export type WebhookTx = {
  findOrder: (razorpayOrderId: string) => Promise<ReconcileOrder | null>
  markPaid: (orderId: number | string, paymentId: string) => Promise<TransitionResult>
  markRefunded: (orderId: number | string, from: OrderStatus) => Promise<TransitionResult>
}
export type WebhookStore = {
  // Records the event and runs `fn`, once per event ID; a repeat answers 'duplicate' and runs nothing.
  once: (
    event: { provider: 'razorpay'; eventId: string; type: string },
    fn: (tx: WebhookTx) => Promise<{ result: EventResult; orderId?: number | string }>,
  ) => Promise<EventResult | 'duplicate'>
}
export type WebhookDeps = { webhookSecret: string | null; store: WebhookStore; log: (message: string) => void }

const Envelope = z.object({ event: z.string().min(1).max(64), payload: z.record(z.string(), z.unknown()) })
const PaymentEntity = z.object({
  id: z.string().regex(/^pay_[A-Za-z0-9]{1,40}$/),
  order_id: z.string().regex(/^order_[A-Za-z0-9]{1,40}$/),
  amount: z.number().int(),
  currency: z.string(),
  amount_refunded: z.number().int().optional(),
})
const HANDLED = new Set(['payment.captured', 'payment.failed', 'refund.processed'])

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function handleRazorpayWebhook(rawBody: string, headers: Headers, deps: WebhookDeps): Promise<Response> {
  if (!deps.webhookSecret) return reply(503, { error: 'webhook_not_configured' })
  if (!verifyWebhookSignature(rawBody, headers.get('x-razorpay-signature'), deps.webhookSecret)) return reply(401, { error: 'bad_signature' })

  const eventId = headers.get('x-razorpay-event-id') ?? ''
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(eventId)) return reply(400, { error: 'invalid_event_id' })

  let json: unknown
  try {
    json = JSON.parse(rawBody)
  } catch {
    return reply(400, { error: 'invalid_body' })
  }
  const envelope = Envelope.safeParse(json)
  if (!envelope.success) return reply(400, { error: 'invalid_body' })
  const type = envelope.data.event

  let payment: z.infer<typeof PaymentEntity> | null = null
  if (HANDLED.has(type)) {
    const parsed = PaymentEntity.safeParse((envelope.data.payload.payment as { entity?: unknown } | undefined)?.entity)
    if (!parsed.success) return reply(400, { error: 'invalid_body' })
    payment = parsed.data
  }

  let code = '-'
  const result = await deps.store.once({ provider: 'razorpay', eventId, type }, async (tx) => {
    if (!payment) return { result: 'ignored' }
    const order = await tx.findOrder(payment.order_id)
    if (!order) return { result: 'unknown_order' }
    code = order.code

    if (type === 'payment.captured') {
      if (payment.amount !== order.totalPaise || payment.currency !== order.currency) return { result: 'amount_mismatch', orderId: order.id }
      const res = await tx.markPaid(order.id, payment.id)
      return { result: res.ok ? 'processed' : 'ignored', orderId: order.id }
    }
    if (type === 'refund.processed' && (payment.amount_refunded ?? 0) >= order.totalPaise) {
      // Only a full refund changes the status; the state machine refuses it unless the order was paid.
      const res = await tx.markRefunded(order.id, order.status)
      return { result: res.ok ? 'processed' : 'ignored', orderId: order.id }
    }
    // payment.failed (the order stays pending, the parent can pay again) and partial refunds.
    return { result: 'ignored', orderId: order.id }
  })

  deps.log(`[webhook] ${type} ${eventId} ${code} ${result}`)
  return reply(200, { result })
}
