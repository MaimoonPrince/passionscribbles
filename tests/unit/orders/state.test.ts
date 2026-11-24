import { describe, expect, it, vi } from 'vitest'

import { canTransition, ORDER_STATUSES, transition, type OrderStatus, type OrderStore } from '@/lib/orders/state'

// The only moves an order may make (docs/05 8.3, plan R5 step 2). Everything else is refused.
const ALLOWED: [OrderStatus, OrderStatus][] = [
  ['pending', 'paid'],
  ['pending', 'cancelled'],
  ['paid', 'shipped'],
  ['paid', 'refunded'],
  ['shipped', 'delivered'],
  ['shipped', 'refunded'],
  ['delivered', 'refunded'],
]
const isAllowed = (from: OrderStatus, to: OrderStatus) => ALLOWED.some(([f, t]) => f === from && t === to)
const ALL_PAIRS = ORDER_STATUSES.flatMap((from) => ORDER_STATUSES.map((to) => [from, to] as [OrderStatus, OrderStatus]))

// An in-memory store with the same compare-and-set rule the database uses.
function fakeStore(initial: OrderStatus) {
  let status = initial
  const history: unknown[] = []
  const store: OrderStore = {
    compareAndSet: vi.fn(async (_id, from, to) => {
      if (status !== from) return false
      status = to
      return true
    }),
    appendHistory: vi.fn(async (_id, entry) => {
      history.push(entry)
    }),
    issueInvoice: vi.fn(async () => {}),
  }
  return { store, history, status: () => status }
}

const at = new Date('2026-11-21T10:00:00Z')
const now = () => at

describe('order state machine: the allowed moves', () => {
  it('knows six statuses', () => {
    expect(ORDER_STATUSES).toEqual(['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'])
  })

  it.each(ALL_PAIRS)('%s → %s is allowed only if listed', (from, to) => {
    expect(canTransition(from, to)).toBe(isAllowed(from, to))
  })

  it('refuses unknown statuses', () => {
    expect(canTransition('pending', 'failed' as OrderStatus)).toBe(false)
    expect(canTransition('paid' as OrderStatus, '' as OrderStatus)).toBe(false)
  })
})

describe('transition(): changes the order only through the allowed moves', () => {
  it.each(ALL_PAIRS.filter(([f, t]) => !isAllowed(f, t)))('%s → %s is refused and touches nothing', async (from, to) => {
    const { store, status } = fakeStore(from)
    const onPaid = vi.fn()
    const res = await transition(store, 7, from, to, { reason: 'test' }, { onPaid, now })
    expect(res).toEqual({ ok: false, error: 'not_allowed' })
    expect(store.compareAndSet).not.toHaveBeenCalled()
    expect(store.appendHistory).not.toHaveBeenCalled()
    expect(store.issueInvoice).not.toHaveBeenCalled()
    expect(onPaid).not.toHaveBeenCalled()
    expect(status()).toBe(from)
  })

  it.each(ALLOWED)('%s → %s changes the status and records who, when and why', async (from, to) => {
    const { store, history, status } = fakeStore(from)
    const res = await transition(store, 7, from, to, { by: 3, reason: 'staff action' }, { now })
    expect(res).toEqual({ ok: true })
    expect(status()).toBe(to)
    expect(history).toEqual([{ from, to, at, by: 3, reason: 'staff action' }])
  })

  it('records a system change with no staff member', async () => {
    const { store, history } = fakeStore('pending')
    await transition(store, 7, 'pending', 'paid', { reason: 'razorpay webhook' }, { now })
    expect(history).toEqual([{ from: 'pending', to: 'paid', at, by: null, reason: 'razorpay webhook' }])
  })

  it('refuses a stale move (the order is no longer in the "from" status) and records nothing', async () => {
    const { store, history, status } = fakeStore('paid')
    const onPaid = vi.fn()
    const res = await transition(store, 7, 'pending', 'paid', { reason: 'late webhook' }, { onPaid, now })
    expect(res).toEqual({ ok: false, error: 'stale' })
    expect(history).toEqual([])
    expect(store.issueInvoice).not.toHaveBeenCalled()
    expect(onPaid).not.toHaveBeenCalled()
    expect(status()).toBe('paid')
  })
})

describe('transition(): fulfilment runs only on pending → paid, exactly once', () => {
  it('runs onPaid once on pending → paid, after the history is written', async () => {
    const { store } = fakeStore('pending')
    const order: string[] = []
    vi.mocked(store.appendHistory).mockImplementation(async () => {
      order.push('history')
    })
    const onPaid = vi.fn(async () => {
      order.push('onPaid')
    })
    await transition(store, 7, 'pending', 'paid', { reason: 'webhook' }, { onPaid, now })
    expect(onPaid).toHaveBeenCalledTimes(1)
    expect(onPaid).toHaveBeenCalledWith(7)
    expect(order).toEqual(['history', 'onPaid'])
  })

  it('a second pending → paid (a replay, or webhook and reconcile racing) does not run onPaid again', async () => {
    const { store } = fakeStore('pending')
    const onPaid = vi.fn()
    const first = await transition(store, 7, 'pending', 'paid', { reason: 'webhook' }, { onPaid, now })
    const second = await transition(store, 7, 'pending', 'paid', { reason: 'reconcile' }, { onPaid, now })
    expect(first).toEqual({ ok: true })
    expect(second).toEqual({ ok: false, error: 'stale' })
    expect(onPaid).toHaveBeenCalledTimes(1)
  })

  it.each(ALLOWED.filter(([f, t]) => !(f === 'pending' && t === 'paid')))('%s → %s never runs onPaid', async (from, to) => {
    const { store } = fakeStore(from)
    const onPaid = vi.fn()
    await transition(store, 7, from, to, { reason: 'test' }, { onPaid, now })
    expect(onPaid).not.toHaveBeenCalled()
  })
})

// Invoice numbers (docs/05 8.4; plan R6 step 5): given inside the same transaction that marks the
// order paid, so a rolled-back payment gives its number back and two payments never share one.
describe('transition(): the invoice number is issued only on pending → paid, exactly once', () => {
  it('issues the invoice once, with the time of payment, after the history and before fulfilment', async () => {
    const { store } = fakeStore('pending')
    const steps: string[] = []
    vi.mocked(store.appendHistory).mockImplementation(async () => {
      steps.push('history')
    })
    vi.mocked(store.issueInvoice).mockImplementation(async () => {
      steps.push('invoice')
    })
    await transition(store, 7, 'pending', 'paid', { reason: 'webhook' }, { onPaid: async () => void steps.push('onPaid'), now })
    expect(store.issueInvoice).toHaveBeenCalledTimes(1)
    expect(store.issueInvoice).toHaveBeenCalledWith(7, at)
    expect(steps).toEqual(['history', 'invoice', 'onPaid'])
  })

  it('a replayed or racing pending → paid does not issue a second invoice', async () => {
    const { store } = fakeStore('pending')
    await transition(store, 7, 'pending', 'paid', { reason: 'webhook' }, { now })
    await transition(store, 7, 'pending', 'paid', { reason: 'reconcile' }, { now })
    expect(store.issueInvoice).toHaveBeenCalledTimes(1)
  })

  it.each(ALLOWED.filter(([f, t]) => !(f === 'pending' && t === 'paid')))('%s → %s never issues an invoice', async (from, to) => {
    const { store } = fakeStore(from)
    await transition(store, 7, from, to, { reason: 'test' }, { now })
    expect(store.issueInvoice).not.toHaveBeenCalled()
  })

  it('if issuing the invoice fails, fulfilment does not run (the caller rolls the transaction back)', async () => {
    const { store } = fakeStore('pending')
    vi.mocked(store.issueInvoice).mockRejectedValue(new Error('counter missing'))
    const onPaid = vi.fn()
    await expect(transition(store, 7, 'pending', 'paid', { reason: 'webhook' }, { onPaid, now })).rejects.toThrow('counter missing')
    expect(onPaid).not.toHaveBeenCalled()
  })
})
