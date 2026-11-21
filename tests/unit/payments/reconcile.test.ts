import { describe, expect, it, vi } from 'vitest'

import { reconcileOrder, reconcilePayment, type ReconcileDeps, type ReconcileOrder } from '@/lib/payments/reconcile'
import type { RazorpayPayment } from '@/lib/payments/razorpay'

const order: ReconcileOrder = { id: 42, code: 'PS-1042', status: 'pending', totalPaise: 198000, currency: 'INR', providerOrderId: 'order_Abc' }
const captured: RazorpayPayment = { id: 'pay_X1', order_id: 'order_Abc', status: 'captured', amount: 198000, currency: 'INR' }

function deps(payment: RazorpayPayment | null, markPaidResult: { ok: true } | { ok: false; error: 'stale' } = { ok: true }) {
  const d: ReconcileDeps = {
    fetchPayment: vi.fn(async () => payment),
    markPaid: vi.fn(async () => markPaidResult),
    log: vi.fn(),
  }
  return d
}

// Asks Razorpay itself (server to server) whether a payment was captured for this order, for this
// amount, and only then moves the order pending → paid. The browser's word is never enough.
describe('reconcilePayment', () => {
  it('marks the order paid when Razorpay confirms a captured payment of the right amount for this order', async () => {
    const d = deps(captured)
    expect(await reconcilePayment(order, 'pay_X1', d)).toBe('paid')
    expect(d.markPaid).toHaveBeenCalledWith(42, 'pay_X1')
  })

  it.each([
    ['authorized but not captured', { ...captured, status: 'authorized' }, 'not_captured'],
    ['failed', { ...captured, status: 'failed' }, 'not_captured'],
    ['for another Razorpay order', { ...captured, order_id: 'order_Other' }, 'wrong_order'],
    ['for a different amount', { ...captured, amount: 100 }, 'amount_mismatch'],
    ['in a different currency', { ...captured, currency: 'USD' }, 'amount_mismatch'],
  ])('leaves the order pending when the payment is %s', async (_name, payment, result) => {
    const d = deps(payment as RazorpayPayment)
    expect(await reconcilePayment(order, 'pay_X1', d)).toBe(result)
    expect(d.markPaid).not.toHaveBeenCalled()
  })

  it('logs an amount mismatch with the order code only', async () => {
    const d = deps({ ...captured, amount: 100 })
    await reconcilePayment(order, 'pay_X1', d)
    expect(d.log).toHaveBeenCalledWith('[reconcile] amount or currency mismatch for PS-1042')
  })

  it('leaves the order alone when Razorpay knows no such payment', async () => {
    const d = deps(null)
    expect(await reconcilePayment(order, 'pay_X1', d)).toBe('not_found')
    expect(d.markPaid).not.toHaveBeenCalled()
  })

  it('does nothing for an order that is no longer pending', async () => {
    const d = deps(captured)
    expect(await reconcilePayment({ ...order, status: 'paid' }, 'pay_X1', d)).toBe('already')
    expect(d.fetchPayment).not.toHaveBeenCalled()
    expect(d.markPaid).not.toHaveBeenCalled()
  })

  it('reports "already" when the webhook won the race to mark it paid', async () => {
    const d = deps(captured, { ok: false, error: 'stale' })
    expect(await reconcilePayment(order, 'pay_X1', d)).toBe('already')
  })

  it('does nothing for an order with no Razorpay order (e.g. Pay on WhatsApp)', async () => {
    const d = deps(captured)
    expect(await reconcilePayment({ ...order, providerOrderId: null }, 'pay_X1', d)).toBe('wrong_order')
    expect(d.fetchPayment).not.toHaveBeenCalled()
  })
})

describe('reconcileOrder: no payment id known (the order page or the reconcile job)', () => {
  it('finds the captured payment among the attempts on the Razorpay order and checks it', async () => {
    const d = deps(captured)
    const failed = { ...captured, id: 'pay_F1', status: 'failed' }
    const list = vi.fn(async () => [failed, captured])
    expect(await reconcileOrder(order, list, d)).toBe('paid')
    expect(list).toHaveBeenCalledWith('order_Abc')
    expect(d.markPaid).toHaveBeenCalledWith(42, 'pay_X1')
  })

  it('leaves the order pending when no attempt was captured', async () => {
    const d = deps(captured)
    expect(await reconcileOrder(order, vi.fn(async () => [{ ...captured, status: 'failed' }]), d)).toBe('not_captured')
    expect(d.markPaid).not.toHaveBeenCalled()
  })

  it('does not ask Razorpay about an order that is not pending or has no Razorpay order', async () => {
    const list = vi.fn(async () => [captured])
    expect(await reconcileOrder({ ...order, status: 'paid' }, list, deps(captured))).toBe('already')
    expect(await reconcileOrder({ ...order, providerOrderId: null }, list, deps(captured))).toBe('wrong_order')
    expect(list).not.toHaveBeenCalled()
  })
})
