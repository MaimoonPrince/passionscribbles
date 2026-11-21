import { createHash, timingSafeEqual } from 'node:crypto'

import type { TransitionResult } from '@/lib/orders/state'
import type { ReconcileOrder, ReconcileResult } from '@/lib/payments/reconcile'

// GET /api/cron/reconcile (docs/02 section 10 step 6; plan R5 step 20). For online orders still pending:
// ask Razorpay whether a payment was captured (a missed webhook), and cancel those that stayed unpaid for
// 24 hours (plan decision 4). Pay on WhatsApp orders are never touched: the founder decides those.
// Also clears rate-limit counters whose window has ended.

export type CronOrder = ReconcileOrder & { paymentChoice: 'online' | 'whatsapp'; createdAt: string }
export type CronDeps = {
  secret: string | null // CRON_SECRET; Vercel Cron sends it as "Authorization: Bearer <secret>"
  now: () => Date
  pendingOnline: (createdBefore: Date) => Promise<CronOrder[]>
  reconcile: (order: CronOrder) => Promise<ReconcileResult>
  cancel: (order: CronOrder) => Promise<TransitionResult>
  pruneRateLimits: (before: Date) => Promise<number>
  log: (message: string) => void
}

const CHECK_AFTER_MS = 10 * 60_000
const CANCEL_AFTER_MS = 24 * 3_600_000
// Only these mean Razorpay vouches the order was not paid; anything else leaves it for a person to look at.
const UNPAID: ReconcileResult[] = ['not_captured', 'wrong_order']

const digest = (s: string) => createHash('sha256').update(s).digest()
const authorised = (header: string | null, secret: string) => header !== null && timingSafeEqual(digest(header), digest(`Bearer ${secret}`))
const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function handleReconcileCron(authHeader: string | null, deps: CronDeps): Promise<Response> {
  if (!deps.secret) return reply(503, { error: 'cron_not_configured' })
  if (!authorised(authHeader, deps.secret)) return reply(401, { error: 'unauthorised' })

  const now = deps.now()
  const orders = (await deps.pendingOnline(new Date(now.getTime() - CHECK_AFTER_MS))).filter((o) => o.paymentChoice === 'online')
  let paid = 0
  let cancelled = 0
  for (const order of orders) {
    let result: ReconcileResult
    try {
      result = await deps.reconcile(order)
    } catch {
      deps.log(`[cron] could not check ${order.code}`)
      continue
    }
    if (result === 'paid') paid++
    const old = now.getTime() - new Date(order.createdAt).getTime() > CANCEL_AFTER_MS
    if (old && UNPAID.includes(result) && (await deps.cancel(order)).ok) cancelled++
  }

  const pruned = await deps.pruneRateLimits(now)
  deps.log(`[cron] checked ${orders.length}, paid ${paid}, cancelled ${cancelled}, pruned ${pruned}`)
  return reply(200, { checked: orders.length, paid, cancelled, pruned })
}
