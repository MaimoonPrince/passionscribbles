import { z } from 'zod'

import { hasRole, type Role } from '@/access/users'
import type { OrderStatus, TransitionResult } from '@/lib/orders/state'

// The founder's named actions on an order (docs/05 8.3; plan R5 step 17). Staff never type a status:
// each action checks who is asking, what state the order is in and what was entered, then moves the
// order through the state machine, recording who did it and when.

export type OrderAction = 'mark-paid-upi' | 'mark-shipped' | 'mark-delivered' | 'cancel'
export type ActionOrder = { id: number | string; code: string; status: OrderStatus; paymentChoice: 'online' | 'whatsapp'; totalPaise: number; hasHardCopy: boolean }
type Fields = Partial<Record<'upiReference' | 'courier' | 'trackingNumber' | 'paidAt' | 'shippedAt' | 'deliveredAt', string> & { amountReceivedPaise: number }>

export type ActionDeps = {
  user: { id: number | string; role?: Role | null } | null
  sameOrigin: boolean // the request came from our own admin pages
  now: () => Date
  findOrder: (id: number | string) => Promise<ActionOrder | null>
  // One transaction: the status change (compare-and-set + history), then these fields.
  apply: (
    id: number | string,
    from: OrderStatus,
    to: OrderStatus,
    meta: { by: number | string; reason: string },
    fields: Fields,
    onPaid?: (orderId: number | string) => Promise<void>,
  ) => Promise<TransitionResult>
  onPaid: (orderId: number | string) => Promise<void>
}

type Rule = {
  roles: Role[]
  from: OrderStatus
  to: OrderStatus
  body: z.ZodType
  check?: (order: ActionOrder, body: Record<string, unknown>) => string | null
  fields: (body: Record<string, unknown>, now: string) => Fields
  reason: (body: Record<string, unknown>) => string
}

const RULES: Record<OrderAction, Rule> = {
  'mark-paid-upi': {
    roles: ['owner', 'fulfilment'],
    from: 'pending',
    to: 'paid',
    body: z.object({ upiReference: z.string().trim().regex(/^[A-Za-z0-9-]{6,35}$/), amountReceivedPaise: z.number().int().min(0) }),
    // Razorpay marks online orders paid; staff only confirm UPI payments taken in the WhatsApp chat.
    check: (o, b) => (o.paymentChoice !== 'whatsapp' ? 'not_whatsapp_order' : b.amountReceivedPaise !== o.totalPaise ? 'amount_mismatch' : null),
    fields: (b, now) => ({ upiReference: String(b.upiReference), amountReceivedPaise: Number(b.amountReceivedPaise), paidAt: now }),
    reason: () => 'marked paid (UPI)',
  },
  'mark-shipped': {
    roles: ['owner', 'fulfilment'],
    from: 'paid',
    to: 'shipped',
    body: z.object({ courier: z.string().trim().min(2).max(60), trackingNumber: z.string().trim().regex(/^[A-Za-z0-9-]{3,40}$/) }),
    check: (o) => (o.hasHardCopy ? null : 'no_hard_copy'),
    fields: (b, now) => ({ courier: String(b.courier), trackingNumber: String(b.trackingNumber), shippedAt: now }),
    reason: () => 'marked shipped',
  },
  'mark-delivered': {
    roles: ['owner', 'fulfilment'],
    from: 'shipped',
    to: 'delivered',
    body: z.object({}),
    fields: (_b, now) => ({ deliveredAt: now }),
    reason: () => 'marked delivered',
  },
  cancel: {
    roles: ['owner'],
    from: 'pending',
    to: 'cancelled',
    body: z.object({ reason: z.string().trim().max(200).optional() }),
    fields: () => ({}),
    reason: (b) => (b.reason ? `cancelled: ${b.reason}` : 'cancelled'),
  },
}

type Result = { status: number; body: Record<string, string> }
const STATUS_FOR: Record<string, number> = { amount_mismatch: 422 }

export async function runOrderAction(action: OrderAction, orderId: number | string, input: unknown, deps: ActionDeps): Promise<Result> {
  const rule = RULES[action]
  if (!rule) return { status: 404, body: { error: 'unknown_action' } }
  if (!deps.sameOrigin || !deps.user || !hasRole(deps.user, ...rule.roles)) return { status: 403, body: { error: 'forbidden' } }

  const parsed = rule.body.safeParse(input ?? {})
  if (!parsed.success) return { status: 400, body: { error: 'invalid_request' } }
  const body = parsed.data as Record<string, unknown>

  const order = await deps.findOrder(orderId)
  if (!order) return { status: 404, body: { error: 'not_found' } }

  const problem = order.status !== rule.from ? 'wrong_status' : rule.check?.(order, body)
  if (problem) return { status: STATUS_FOR[problem] ?? 409, body: { error: problem } }

  const res = await deps.apply(
    order.id,
    rule.from,
    rule.to,
    { by: deps.user.id, reason: rule.reason(body) },
    rule.fields(body, deps.now().toISOString()),
    rule.to === 'paid' ? deps.onPaid : undefined,
  )
  return res.ok ? { status: 200, body: { status: rule.to } } : { status: 409, body: { error: res.error } }
}
