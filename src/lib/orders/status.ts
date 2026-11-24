import { z } from 'zod'

import type { Format, Style } from '@/lib/catalogue/buy-box'
import type { OrderStatus } from '@/lib/orders/state'
import { hashToken } from '@/lib/orders/token'
import { tooManyResponse, type LimitResult } from '@/lib/rate-limit'

// POST /api/orders/status { token, pay? } (plan R5 step 16). The order page asks with its private token,
// in the body so it never sits in a URL query or a log. The answer carries only what the page shows:
// no name, phone, email or address. While an online order is pending it first asks Razorpay directly
// (in case the verify call or the webhook never came), and with `pay` it starts a Razorpay order if
// the checkout could not.

export type StatusOrder = {
  id: number | string
  code: string
  status: OrderStatus
  paymentChoice: 'online' | 'whatsapp'
  providerOrderId: string | null
  currency: string
  items: { title: string; format: Format; style: Style | null; quantity: number; linePaise: number }[]
  subtotalPaise: number
  shippingPaise: number
  totalPaise: number
  hasInvoice: boolean // the order page shows "View invoice"; the number itself stays on the invoice
}
type Payment = { keyId: string; razorpayOrderId: string; amount: number; currency: string }
export type PublicOrder = Omit<StatusOrder, 'id' | 'providerOrderId'> & { payment: Payment | null }

export type StatusDeps = {
  rateLimit: () => Promise<LimitResult>
  findByTokenHash: (hash: string) => Promise<StatusOrder | null>
  keyId: string | null // null while Razorpay is not set up
  reconcile: (order: StatusOrder) => Promise<void>
  startPayment: (order: StatusOrder) => Promise<void>
}

const StatusRequest = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/), pay: z.boolean().optional() })
const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } })

// Picks the shown fields one by one, so nothing else on the order record can leak through.
export function toPublicOrder(o: StatusOrder, keyId: string | null): PublicOrder {
  const payable = o.status === 'pending' && o.paymentChoice === 'online' && o.providerOrderId && keyId
  return {
    code: o.code,
    status: o.status,
    paymentChoice: o.paymentChoice,
    currency: o.currency,
    items: o.items.map((i) => ({ title: i.title, format: i.format, style: i.style, quantity: i.quantity, linePaise: i.linePaise })),
    subtotalPaise: o.subtotalPaise,
    shippingPaise: o.shippingPaise,
    totalPaise: o.totalPaise,
    hasInvoice: o.hasInvoice,
    payment: payable ? { keyId, razorpayOrderId: o.providerOrderId!, amount: o.totalPaise, currency: o.currency } : null,
  }
}

export async function handleOrderStatus(body: unknown, deps: StatusDeps): Promise<Response> {
  const allowed = await deps.rateLimit()
  if (!allowed.ok) return tooManyResponse(allowed.retryAfterSeconds)

  const parsed = StatusRequest.safeParse(body)
  if (!parsed.success) return reply(400, { error: 'invalid_request' })

  const hash = hashToken(parsed.data.token)
  let order = await deps.findByTokenHash(hash)
  if (!order) return reply(404, { error: 'not_found' })

  const pendingOnline = order.status === 'pending' && order.paymentChoice === 'online' && deps.keyId
  if (pendingOnline && order.providerOrderId) {
    await deps.reconcile(order)
    order = (await deps.findByTokenHash(hash)) ?? order
  } else if (pendingOnline && parsed.data.pay) {
    await deps.startPayment(order)
    order = (await deps.findByTokenHash(hash)) ?? order
  }
  return reply(200, toPublicOrder(order, deps.keyId))
}
