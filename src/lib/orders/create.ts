import { quoteBag, type QuoteError, type ShippingRule, type VariantLookup } from '@/lib/checkout/price'
import { CheckoutDetails, CONSENT_TEXT_VERSION } from '@/lib/orders/details'
import { hashToken } from '@/lib/orders/token'

// Saves a new order as "pending" (docs/05 8.1 step 4; plan R5 step 10). Every amount comes from the
// server's quote; the browser sends only what it wants and who it is for. No account is needed:
// a guest order is the normal case, and nothing here looks at a session.

export type NewOrder = {
  status: 'pending'
  paymentChoice: 'online' | 'whatsapp'
  provider?: 'razorpay'
  currency: 'INR'
  items: {
    productId: string
    variantId: string
    title: string
    label: string
    format: 'hardcopy' | 'pdf'
    style: 'straight' | 'slanting' | 'both' | null
    unitPaise: number
    quantity: number
    linePaise: number
  }[]
  subtotalPaise: number
  shippingPaise: number
  totalPaise: number
  name: string
  phone: string
  email: string
  address?: { line1: string; line2?: string; city: string; state: string; pin: string }
  country: 'IN'
  language: 'en' | 'ta' | 'hi'
  consentAt: string
  consentTextVersion: string
  accessTokenHash: string
}

export type CreateDeps = {
  lookup: VariantLookup
  shipping: ShippingRule
  whatsappEnabled: boolean // Settings → WhatsApp number is set
  onlineEnabled: boolean // Razorpay keys are set
  now: () => Date
  randomToken: () => string
  // Saves the order and gives it its code (the database sets both in one transaction).
  insertOrder: (data: NewOrder) => Promise<{ id: number | string; code: string }>
}

type Created = { id: number | string; code: string; token: string; paymentChoice: NewOrder['paymentChoice']; totalPaise: number; currency: 'INR' }
export type CreateResult =
  | { ok: true; order: Created }
  | { ok: false; status: 400; error: 'invalid_request'; fields: string[] }
  | { ok: false; status: 422; error: QuoteError | 'address_required' | 'whatsapp_unavailable' | 'online_unavailable' }

export const orderCode = (id: number | string): string => `PS-${1000 + Number(id)}`

export async function createOrder(input: unknown, deps: CreateDeps): Promise<CreateResult> {
  const parsed = CheckoutDetails.safeParse(input)
  // Only the names of the bad fields go back, never what was typed in them.
  if (!parsed.success) {
    return { ok: false, status: 400, error: 'invalid_request', fields: [...new Set(parsed.error.issues.map((i) => i.path.join('.')))] }
  }
  const d = parsed.data
  if (d.paymentChoice === 'whatsapp' && !deps.whatsappEnabled) return { ok: false, status: 422, error: 'whatsapp_unavailable' }
  if (d.paymentChoice === 'online' && !deps.onlineEnabled) return { ok: false, status: 422, error: 'online_unavailable' }

  const priced = await quoteBag(d.items, deps.lookup, deps.shipping)
  if (!priced.ok) return { ok: false, status: 422, error: priced.error }
  const { quote } = priced

  const hasHardCopy = quote.lines.some((l) => l.format === 'hardcopy')
  if (hasHardCopy && !d.address) return { ok: false, status: 422, error: 'address_required' }

  const token = deps.randomToken()
  const data: NewOrder = {
    status: 'pending',
    paymentChoice: d.paymentChoice,
    ...(d.paymentChoice === 'online' ? { provider: 'razorpay' as const } : {}),
    currency: quote.currency,
    items: quote.lines.map((l) => ({
      productId: String(l.productId),
      variantId: l.variantId,
      title: l.title,
      label: l.label,
      format: l.format,
      style: l.style,
      unitPaise: l.unitPaise,
      quantity: l.quantity,
      linePaise: l.linePaise,
    })),
    subtotalPaise: quote.subtotalPaise,
    shippingPaise: quote.shippingPaise,
    totalPaise: quote.totalPaise,
    name: d.name,
    phone: d.phone,
    email: d.email,
    // A PDF-only order keeps no address, even if one was typed.
    ...(hasHardCopy && d.address ? { address: { ...d.address, line2: d.address.line2 || undefined } } : {}),
    country: 'IN',
    language: d.language,
    consentAt: deps.now().toISOString(),
    consentTextVersion: CONSENT_TEXT_VERSION,
    accessTokenHash: hashToken(token),
  }

  const { id, code } = await deps.insertOrder(data)
  return { ok: true, order: { id, code, token, paymentChoice: d.paymentChoice, totalPaise: quote.totalPaise, currency: quote.currency } }
}
