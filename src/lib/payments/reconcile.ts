import type { OrderStatus, TransitionResult } from '@/lib/orders/state'
import type { RazorpayPayment } from '@/lib/payments/razorpay'

// Asks Razorpay, server to server, about one payment and moves the order pending → paid only if it was
// captured for this Razorpay order, for exactly the order's total and currency (plan R5 step 12).
// Used by the verify route, the order page's status check and the reconcile job. The webhook makes
// the same checks on its own copy of the payment.

export type ReconcileOrder = {
  id: number | string
  code: string
  status: OrderStatus
  totalPaise: number
  currency: string
  providerOrderId: string | null
}
export type ReconcileDeps = {
  fetchPayment: (paymentId: string) => Promise<RazorpayPayment | null>
  markPaid: (orderId: number | string, paymentId: string) => Promise<TransitionResult>
  log: (message: string) => void
}
export type ReconcileResult = 'paid' | 'already' | 'not_captured' | 'amount_mismatch' | 'wrong_order' | 'not_found'

export async function reconcilePayment(order: ReconcileOrder, paymentId: string, deps: ReconcileDeps): Promise<ReconcileResult> {
  if (order.status !== 'pending') return 'already'
  if (!order.providerOrderId) return 'wrong_order'

  const payment = await deps.fetchPayment(paymentId)
  if (!payment) return 'not_found'
  if (payment.order_id !== order.providerOrderId) return 'wrong_order'
  if (payment.status !== 'captured') return 'not_captured'
  if (payment.amount !== order.totalPaise || payment.currency !== order.currency) {
    deps.log(`[reconcile] amount or currency mismatch for ${order.code}`)
    return 'amount_mismatch'
  }

  const res = await deps.markPaid(order.id, payment.id)
  return res.ok ? 'paid' : 'already'
}

// When no payment id is known (the order page polling, or the reconcile job): look at every attempt on
// the Razorpay order and check the captured one, if any, exactly as above.
export async function reconcileOrder(
  order: ReconcileOrder,
  listPayments: (razorpayOrderId: string) => Promise<RazorpayPayment[]>,
  deps: ReconcileDeps,
): Promise<ReconcileResult> {
  if (order.status !== 'pending') return 'already'
  if (!order.providerOrderId) return 'wrong_order'
  const captured = (await listPayments(order.providerOrderId)).find((p) => p.status === 'captured')
  return captured ? reconcilePayment(order, captured.id, deps) : 'not_captured'
}
