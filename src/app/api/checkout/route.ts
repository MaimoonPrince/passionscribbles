import config from '@payload-config'
import { after } from 'next/server'
import { getPayload } from 'payload'

import { handleCheckoutRequest } from '@/lib/checkout/handler'
import { catalogueLookup, shippingRule } from '@/lib/checkout/load'
import { resendMailer } from '@/lib/email'
import { dbNotifier, siteUrlFor } from '@/lib/orders/notify'
import { insertOrder } from '@/lib/orders/store'
import { newToken } from '@/lib/orders/token'
import { razorpayFromEnv } from '@/lib/payments/razorpay'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'
import { toPublicSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

// POST /api/checkout: place an order (see src/lib/checkout/handler.ts). No login needed, ever.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // answered 400
  }

  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })
  const notify = dbNotifier(payload, resendMailer(), siteUrlFor(request))

  return handleCheckoutRequest(body, {
    // Generous, because many Indian mobile users share one IP address.
    rateLimit: () =>
      limit(dbCounterStore(payload), { name: 'checkout', subject: clientIp(request.headers), max: 20, windowSeconds: 600, secret: process.env.PAYLOAD_SECRET ?? '' }),
    orderDeps: {
      lookup: catalogueLookup(payload),
      shipping: await shippingRule(payload),
      whatsappEnabled: Boolean(toPublicSettings(settings).whatsappNumber),
      now: () => new Date(),
      randomToken: newToken,
      insertOrder: insertOrder(payload),
    },
    razorpay: razorpayFromEnv(),
    saveProviderOrderId: async (id, razorpayOrderId) => {
      await payload.update({ collection: 'orders', id, data: { providerOrderId: razorpayOrderId }, overrideAccess: true, depth: 0 })
    },
    // The founder's alert and the customer's order link, sent after the response so checkout stays quick.
    onCreated: ({ id, token }) => after(() => notify.newOrder(id, token)),
    log: (message) => console.warn(message),
  })
}
