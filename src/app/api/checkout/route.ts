import config from '@payload-config'
import { getPayload } from 'payload'

import { handleQuote, type CatalogueVariant } from '@/lib/checkout/price'
import { SHIPPING_INDIA_DEFAULT_PAISE } from '@/lib/settings'

export const dynamic = 'force-dynamic'

// POST /api/checkout  { items: [{ variantId, quantity }] }  →  server-computed prices and shipping.
// (Becomes POST /api/bag/quote in R5 step 8, when this address starts creating orders.)
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // handleQuote answers 400
  }

  const payload = await getPayload({ config })
  // Settings are staff-only through the API; the server reads the one number it needs.
  const settings = await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })

  const result = await handleQuote(
    body,
    async (ids) => {
      const { docs } = await payload.find({
        collection: 'products',
        overrideAccess: false, // visitor access: published products only
        depth: 0,
        limit: ids.length,
        where: { 'variants.id': { in: ids } },
      })
      const found = new Map<string, CatalogueVariant>()
      for (const product of docs) {
        for (const v of product.variants) {
          if (v.id && ids.includes(v.id)) {
            found.set(v.id, {
              productId: product.id,
              productTitle: product.title,
              label: v.label,
              format: v.format,
              style: v.style ?? null,
              pricePaise: v.pricePaise,
              outOfStock: Boolean(product.outOfStock),
            })
          }
        }
      }
      return found
    },
    { indiaPaise: settings.shippingIndiaPaise ?? SHIPPING_INDIA_DEFAULT_PAISE },
  )

  return Response.json(result.body, { status: result.status, headers: { 'cache-control': 'no-store' } })
}
