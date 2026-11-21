import config from '@payload-config'
import { getPayload } from 'payload'

import { resendMailer } from '@/lib/email'
import { dbNotifier, siteUrlFor } from '@/lib/orders/notify'
import { handleRazorpayWebhook } from '@/lib/payments/webhook'
import { dbWebhookStore } from '@/lib/payments/webhook-store'

export const dynamic = 'force-dynamic'

// POST /api/webhooks/razorpay (see src/lib/payments/webhook.ts). Set this URL and its secret in the
// Razorpay dashboard (Test mode) with the events payment.captured, payment.failed and refund.processed.
// No rate limit: every request must carry a valid signature, and Razorpay retries what we refuse.
export async function POST(request: Request) {
  const rawBody = await request.text() // the exact bytes Razorpay signed; never re-serialised
  const payload = await getPayload({ config })
  return handleRazorpayWebhook(rawBody, request.headers, {
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || null,
    store: dbWebhookStore(payload, dbNotifier(payload, resendMailer(), siteUrlFor(request)).paid),
    log: (message) => console.info(message),
  })
}
