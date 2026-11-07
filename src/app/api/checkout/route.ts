import config from '@payload-config'
import { getPayload } from 'payload'

import { handleCheckout, type CatalogueVariant } from '@/lib/checkout/price'

export const dynamic = 'force-dynamic'

// POST /api/checkout  { items: [{ variantId, quantity }] }  →  server-computed prices.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // handleCheckout answers 400
  }

  const result = await handleCheckout(body, async (ids) => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'products',
      overrideAccess: false,
      depth: 0,
      limit: ids.length,
      where: { 'variants.id': { in: ids } },
    })
    const found = new Map<string, CatalogueVariant>()
    for (const product of docs) {
      for (const v of product.variants) {
        if (v.id && ids.includes(v.id)) {
          found.set(v.id, { productTitle: product.title, label: v.label, format: v.format, pricePaise: v.pricePaise })
        }
      }
    }
    return found
  })

  return Response.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } })
}
