import type { Payload } from 'payload'

import { deferred, findOrderByRazorpayId, markPaidInTransaction, withOrderTransaction } from '@/lib/orders/db'
import { transition } from '@/lib/orders/state'
import type { WebhookStore } from '@/lib/payments/webhook'

// The webhook's database side. The PaymentEvents row (unique event ID) is inserted first, in the same
// transaction as the order change: a second delivery of the same event waits on that unique key, then
// fails, and is answered "duplicate" with nothing changed.
export function dbWebhookStore(payload: Payload, onPaid?: (orderId: number | string) => Promise<void>): WebhookStore {
  return {
    async once(event, fn) {
      try {
        return await withOrderTransaction(payload, async (store, req, afterCommit) => {
          const row = await payload.create({
            collection: 'payment-events',
            data: { provider: event.provider, eventId: event.eventId, type: event.type, receivedAt: new Date().toISOString(), result: 'ignored' },
            depth: 0,
            overrideAccess: true,
            req,
          })
          const { result, orderId } = await fn({
            findOrder: (razorpayOrderId) => findOrderByRazorpayId(payload, razorpayOrderId, req),
            markPaid: (id, paymentId) => markPaidInTransaction(payload, store, req, id, paymentId, `razorpay webhook ${event.eventId}`, deferred(afterCommit, onPaid)),
            markRefunded: (id, from) => transition(store, id, from, 'refunded', { reason: `razorpay refund ${event.eventId}` }),
          })
          await payload.update({ collection: 'payment-events', id: row.id, data: { result, order: orderId == null ? null : Number(orderId) }, depth: 0, overrideAccess: true, req })
          return result
        })
      } catch (error) {
        // Rolled back. If the event is now on record, another delivery of it won: a duplicate.
        const { totalDocs } = await payload.count({ collection: 'payment-events', where: { eventId: { equals: event.eventId } }, overrideAccess: true })
        if (totalDocs > 0) return 'duplicate'
        throw error // Razorpay retries a failed delivery later
      }
    },
  }
}
