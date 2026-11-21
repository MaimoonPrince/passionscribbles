import config from '@payload-config'
import { getPayload } from 'payload'

import { resendMailer } from '@/lib/email'
import { cancelUnpaid, findOrderByRazorpayId, findPendingOnline, markPaidOnline } from '@/lib/orders/db'
import { dbNotifier, siteUrlFor } from '@/lib/orders/notify'
import { handleReconcileCron } from '@/lib/payments/cron'
import { razorpayFromEnv } from '@/lib/payments/razorpay'
import { reconcileOrder } from '@/lib/payments/reconcile'
import { pruneCounters } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// GET /api/cron/reconcile: see src/lib/payments/cron.ts. Scheduled in vercel.json. On Vercel's free plan
// cron runs once a day (21:30 UTC, 3 am in India); the order page and verify route also reconcile on
// the spot, so a missed webhook is usually caught within seconds.
export async function GET(request: Request) {
  const payload = await getPayload({ config })
  const razorpay = razorpayFromEnv()
  const markPaid = markPaidOnline(payload, dbNotifier(payload, resendMailer(), siteUrlFor(request)).paid)

  return handleReconcileCron(request.headers.get('authorization'), {
    secret: process.env.CRON_SECRET || null,
    now: () => new Date(),
    pendingOnline: (before) => findPendingOnline(payload, before),
    reconcile: async (order) => {
      if (!razorpay) return 'not_found' // can't ask Razorpay: never cancel blind
      if (!order.providerOrderId) return 'wrong_order'
      const current = (await findOrderByRazorpayId(payload, order.providerOrderId)) ?? order
      return reconcileOrder(current, (id) => razorpay.client.fetchOrderPayments(id), {
        fetchPayment: (id) => razorpay.client.fetchPayment(id),
        markPaid,
        log: (message) => console.warn(message),
      })
    },
    cancel: (order) => cancelUnpaid(payload, order.id),
    pruneRateLimits: (before) => pruneCounters(payload, before),
    log: (message) => console.info(message),
  })
}
