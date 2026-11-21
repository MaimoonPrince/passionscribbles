import config from '@payload-config'
import { after } from 'next/server'
import { getPayload } from 'payload'

import { resendMailer } from '@/lib/email'
import { ordersForEmail, rotateOrderToken } from '@/lib/orders/db'
import { handleFindOrders, sendOrderLinks } from '@/lib/orders/find'
import { siteUrlFor } from '@/lib/orders/notify'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/orders/find { email, language }: see src/lib/orders/find.ts.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // answered 400
  }

  const payload = await getPayload({ config })
  const counters = dbCounterStore(payload)
  const secret = process.env.PAYLOAD_SECRET ?? ''
  const siteUrl = siteUrlFor(request)

  return handleFindOrders(body, {
    rateLimitIp: () => limit(counters, { name: 'find-ip', subject: clientIp(request.headers), max: 5, windowSeconds: 3600, secret }),
    // Counted by a keyed hash of the email, never the email itself.
    rateLimitEmail: (email) => limit(counters, { name: 'find-email', subject: email, max: 3, windowSeconds: 3600, secret }),
    sendLinks: (email, language) =>
      after(() =>
        sendOrderLinks(email, language, {
          ordersFor: (e) => ordersForEmail(payload, e),
          rotateToken: (id) => rotateOrderToken(payload, id),
          mailer: resendMailer(),
          siteUrl,
          log: (message) => console.warn(message),
        }),
      ),
  })
}
