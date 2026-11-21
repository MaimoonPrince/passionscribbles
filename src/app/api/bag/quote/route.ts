import config from '@payload-config'
import { getPayload } from 'payload'

import { catalogueLookup, shippingRule } from '@/lib/checkout/load'
import { handleQuote } from '@/lib/checkout/price'
import { clientIp, dbCounterStore, limit, tooManyResponse } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/bag/quote  { items: [{ variantId, quantity }] }  →  server-computed lines, shipping and total.
// The bag and the drawer call it whenever the bag changes, so the limit is generous.
export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const allowed = await limit(dbCounterStore(payload), {
    name: 'quote',
    subject: clientIp(request.headers),
    max: 120,
    windowSeconds: 600,
    secret: process.env.PAYLOAD_SECRET ?? '',
  })
  if (!allowed.ok) return tooManyResponse(allowed.retryAfterSeconds)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // handleQuote answers 400
  }

  const result = await handleQuote(body, catalogueLookup(payload), await shippingRule(payload))
  return Response.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } })
}
