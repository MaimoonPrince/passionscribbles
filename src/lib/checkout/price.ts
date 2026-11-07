import { z } from 'zod'

// Phase 1 checkout stub: prices a cart on the server. No order, no payment yet (phase 4).
// Rule: the browser sends only WHAT it wants (variant IDs and quantities). Every amount comes
// from the database. Unknown fields such as a price or total are dropped by the schema.

const CheckoutRequest = z
  .object({
    items: z
      .array(
        z.object({
          variantId: z.string().min(1).max(64),
          quantity: z.number().int().min(1).max(10),
        }),
      )
      .min(1)
      .max(20),
  })
  .refine((r) => new Set(r.items.map((i) => i.variantId)).size === r.items.length, 'duplicate items')

export type CatalogueVariant = {
  productTitle: string
  label: string
  format: 'hardcopy' | 'pdf'
  pricePaise: number
}
export type VariantLookup = (variantIds: string[]) => Promise<Map<string, CatalogueVariant>>

type Result = { status: number; body: unknown }

export async function handleCheckout(input: unknown, lookup: VariantLookup): Promise<Result> {
  const parsed = CheckoutRequest.safeParse(input)
  if (!parsed.success) return { status: 400, body: { error: 'invalid_request' } }

  const { items } = parsed.data
  const catalogue = await lookup(items.map((i) => i.variantId))

  const lines = []
  for (const { variantId, quantity } of items) {
    const v = catalogue.get(variantId)
    if (!v) return { status: 422, body: { error: 'unknown_item' } }
    if (v.format === 'pdf' && quantity !== 1) return { status: 422, body: { error: 'pdf_quantity' } }
    lines.push({
      variantId,
      title: v.productTitle,
      label: v.label,
      quantity,
      unitPaise: v.pricePaise,
      linePaise: v.pricePaise * quantity,
    })
  }

  const totalPaise = lines.reduce((sum, l) => sum + l.linePaise, 0)
  return { status: 200, body: { currency: 'INR', lines, totalPaise } }
}
