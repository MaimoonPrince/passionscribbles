import { createOrder, type CreateDeps } from '@/lib/orders/create'
import type { RazorpayClient } from '@/lib/payments/razorpay'
import { tooManyResponse, type LimitResult } from '@/lib/rate-limit'

// POST /api/checkout (docs/05 8.1 step 4; plan R5 step 11): save the order as pending, and for Pay
// online start a Razorpay order for the server's total. The answer carries only what the browser
// needs to open Razorpay Checkout and find its order page: no amount it could change, no secret,
// no customer details.

export type CheckoutDeps = {
  rateLimit: () => Promise<LimitResult>
  orderDeps: Omit<CreateDeps, 'onlineEnabled'>
  razorpay: { client: RazorpayClient; keyId: string } | null
  saveProviderOrderId: (orderId: number | string, razorpayOrderId: string) => Promise<void>
  onCreated: (order: { id: number | string; token: string }) => void // emails, after the response
  log: (message: string) => void
}

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function handleCheckoutRequest(body: unknown, deps: CheckoutDeps): Promise<Response> {
  const allowed = await deps.rateLimit()
  if (!allowed.ok) return tooManyResponse(allowed.retryAfterSeconds)

  const res = await createOrder(body, { ...deps.orderDeps, onlineEnabled: Boolean(deps.razorpay) })
  if (!res.ok) {
    const { status, error } = res
    return reply(status, res.status === 400 ? { error, fields: res.fields } : { error })
  }

  const { id, code, token, paymentChoice, totalPaise, currency } = res.order
  deps.onCreated({ id, token })
  if (paymentChoice === 'whatsapp' || !deps.razorpay) return reply(201, { code, token, payment: null })

  try {
    const rzOrder = await deps.razorpay.client.createOrder({ amountPaise: totalPaise, currency, receipt: code, notes: { orderId: String(id) } })
    await deps.saveProviderOrderId(id, rzOrder.id)
    return reply(201, { code, token, payment: { keyId: deps.razorpay.keyId, razorpayOrderId: rzOrder.id, amount: totalPaise, currency } })
  } catch {
    // The order is saved and stays pending; the order page offers "Pay now" again (step 16).
    deps.log(`[checkout] razorpay order failed for ${code}`)
    return reply(502, { error: 'payment_start_failed', code, token })
  }
}
