import { z } from 'zod'

// Prices a bag on the server (plan R5 step 4). The bag quote and order creation both use this.
// Rule: the browser sends only WHAT it wants (variant IDs and quantities). Every amount comes from
// the database and Settings. Unknown fields such as a price, total or shipping are dropped by the schema.

export const BagItems = z
  .array(
    z.object({
      variantId: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(10),
    }),
  )
  .min(1)
  .max(20)
  .refine((items) => new Set(items.map((i) => i.variantId)).size === items.length, 'duplicate items')
export type BagItem = z.infer<typeof BagItems>[number]

const QuoteRequest = z.object({ items: BagItems })

// Razorpay's default per-payment ceiling for INR is ₹5,00,000; a bag above it is surely a mistake.
export const MAX_TOTAL_PAISE = 50_000_000

export type CatalogueVariant = {
  productId: number | string
  productTitle: string
  label: string
  format: 'hardcopy' | 'pdf'
  style: 'straight' | 'slanting' | 'both' | null
  pricePaise: number
  outOfStock: boolean
}
// Returns only published products (it reads with visitor access).
export type VariantLookup = (variantIds: string[]) => Promise<Map<string, CatalogueVariant>>
export type ShippingRule = { indiaPaise: number }

export type QuoteLine = {
  variantId: string
  productId: number | string
  title: string
  label: string
  format: CatalogueVariant['format']
  style: CatalogueVariant['style']
  quantity: number
  unitPaise: number
  linePaise: number
}
export type Quote = { currency: 'INR'; lines: QuoteLine[]; subtotalPaise: number; shippingPaise: number; totalPaise: number }
export type QuoteError = 'unknown_item' | 'pdf_quantity' | 'out_of_stock' | 'too_large'
export type QuoteResult = { ok: true; quote: Quote } | { ok: false; error: QuoteError }

function wholePaise(n: number, what: string): number {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`${what} must be whole paise`)
  return n
}

export async function quoteBag(items: BagItem[], lookup: VariantLookup, shipping: ShippingRule): Promise<QuoteResult> {
  const catalogue = await lookup(items.map((i) => i.variantId))

  const lines: QuoteLine[] = []
  for (const { variantId, quantity } of items) {
    const v = catalogue.get(variantId)
    if (!v) return { ok: false, error: 'unknown_item' }
    if (v.outOfStock) return { ok: false, error: 'out_of_stock' }
    if (v.format === 'pdf' && quantity !== 1) return { ok: false, error: 'pdf_quantity' }
    const unitPaise = wholePaise(v.pricePaise, 'A price')
    lines.push({
      variantId,
      productId: v.productId,
      title: v.productTitle,
      label: v.label,
      format: v.format,
      style: v.style,
      quantity,
      unitPaise,
      linePaise: unitPaise * quantity,
    })
  }

  const subtotalPaise = lines.reduce((sum, l) => sum + l.linePaise, 0)
  // One India charge per order with any hard copy; PDFs travel free (docs/02 section 9).
  const shippingPaise = lines.some((l) => l.format === 'hardcopy') ? wholePaise(shipping.indiaPaise, 'Shipping') : 0
  const totalPaise = subtotalPaise + shippingPaise
  if (totalPaise > MAX_TOTAL_PAISE) return { ok: false, error: 'too_large' }

  return { ok: true, quote: { currency: 'INR', lines, subtotalPaise, shippingPaise, totalPaise } }
}

type Result = { status: number; body: unknown }

export async function handleQuote(input: unknown, lookup: VariantLookup, shipping: ShippingRule): Promise<Result> {
  const parsed = QuoteRequest.safeParse(input)
  if (!parsed.success) return { status: 400, body: { error: 'invalid_request' } }

  const res = await quoteBag(parsed.data.items, lookup, shipping)
  return res.ok ? { status: 200, body: res.quote } : { status: 422, body: { error: res.error } }
}
