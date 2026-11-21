import type { Payload } from 'payload'

import type { CatalogueVariant, ShippingRule, VariantLookup } from '@/lib/checkout/price'
import { SHIPPING_INDIA_DEFAULT_PAISE } from '@/lib/settings'

// What quoteBag needs from the database, shared by the bag quote and checkout.

export function catalogueLookup(payload: Payload): VariantLookup {
  return async (ids) => {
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
  }
}

// Settings are staff-only through the API; the server reads the one number it needs.
export async function shippingRule(payload: Payload): Promise<ShippingRule> {
  const settings = await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })
  return { indiaPaise: settings.shippingIndiaPaise ?? SHIPPING_INDIA_DEFAULT_PAISE }
}
