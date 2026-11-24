// The one place an order's status changes (AGENTS.md: "Order status changes only in server code,
// through the one state-machine module. Fulfilment runs only on pending → paid.").
// docs/05 8.3: pending → paid → shipped → delivered, or cancelled / refunded.
// A failed Razorpay attempt leaves the order pending so the parent can try again (plan R5, decision 4).

export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

const ALLOWED: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return Object.hasOwn(ALLOWED, from) && ALLOWED[from].includes(to)
}

type OrderId = number | string
export type HistoryEntry = { from: OrderStatus; to: OrderStatus; at: Date; by: OrderId | null; reason: string }

// The database side. Callers bind it to one transaction.
export type OrderStore = {
  // Sets the status to `to` only if it is still `from`, atomically (UPDATE … WHERE status = from).
  // Returns true only for the one caller that changed it.
  compareAndSet(orderId: OrderId, from: OrderStatus, to: OrderStatus): Promise<boolean>
  appendHistory(orderId: OrderId, entry: HistoryEntry): Promise<void>
  // Gives the order the next invoice number for the financial year of `at` (docs/05 8.4). Called only
  // on pending → paid, in the same transaction, so a rolled-back payment gives its number back.
  issueInvoice(orderId: OrderId, at: Date): Promise<void>
}

export type TransitionMeta = { by?: OrderId | null; reason: string }
type Hooks = { onPaid?: (orderId: OrderId) => Promise<void> | void; now?: () => Date }
export type TransitionResult = { ok: true } | { ok: false; error: 'not_allowed' | 'stale' }

export async function transition(
  store: OrderStore,
  orderId: OrderId,
  from: OrderStatus,
  to: OrderStatus,
  meta: TransitionMeta,
  hooks: Hooks = {},
): Promise<TransitionResult> {
  if (!canTransition(from, to)) return { ok: false, error: 'not_allowed' }

  // A webhook, the reconcile job and a staff action can race; only one of them wins here.
  const changed = await store.compareAndSet(orderId, from, to)
  if (!changed) return { ok: false, error: 'stale' }

  const at = (hooks.now ?? (() => new Date()))()
  await store.appendHistory(orderId, { from, to, at, by: meta.by ?? null, reason: meta.reason })

  if (from === 'pending' && to === 'paid') {
    await store.issueInvoice(orderId, at)
    await hooks.onPaid?.(orderId)
  }
  return { ok: true }
}
