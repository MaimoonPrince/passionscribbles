import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload, type PayloadRequest } from 'payload'

import type { Locale } from '@/lib/i18n'
import { financialYear, formatInvoiceNumber, INVOICE_PREFIX } from '@/lib/invoice/format'
import { sellerSnapshot } from '@/lib/invoice/seller'
import type { ActionDeps, ActionOrder } from '@/lib/orders/actions'
import { transition, type OrderStatus, type OrderStore, type TransitionResult } from '@/lib/orders/state'
import type { StatusOrder } from '@/lib/orders/status'
import { hashToken, newToken } from '@/lib/orders/token'
import type { CronOrder } from '@/lib/payments/cron'
import type { ReconcileOrder } from '@/lib/payments/reconcile'

// The database side of the state machine (src/lib/orders/state.ts). Server only.

type Sql = { execute: (query: unknown) => Promise<{ rows: Record<string, unknown>[] }> }

// The open transaction's own connection. Payload keeps it in db.sessions (as its own getTransaction
// helper does); we refuse to fall back to a connection outside the transaction.
async function transactionSql(payload: Payload, req: PayloadRequest): Promise<Sql> {
  const id = await req.transactionID
  const session = id ? (payload.db as unknown as { sessions?: Record<string, { db: Sql }> }).sessions?.[String(id)] : undefined
  if (!session) throw new Error('Order changes must run inside a database transaction')
  return session.db
}

type Fulfil = (orderId: number | string) => Promise<void>

// Runs `fn` with an OrderStore bound to one transaction; commits only if it finishes. Work passed to
// `afterCommit` (emails) runs only once the change is committed, never for a rolled-back one, and a
// failure there is logged, never undoing the order change.
export async function withOrderTransaction<T>(
  payload: Payload,
  fn: (store: OrderStore, req: PayloadRequest, afterCommit: (task: () => Promise<void>) => void) => Promise<T>,
): Promise<T> {
  const req = await createLocalReq({}, payload)
  const tasks: (() => Promise<void>)[] = []
  await initTransaction(req)
  let result: T
  try {
    const db = await transactionSql(payload, req)
    const { sql } = await import('@payloadcms/db-postgres')
    const store: OrderStore = {
      // One UPDATE with the old status in its WHERE: of two racing callers, only one gets the row back.
      async compareAndSet(id, from, to) {
        const { rows } = await db.execute(sql`
          UPDATE "orders" SET "status" = ${to}, "updated_at" = now()
          WHERE "id" = ${id} AND "status" = ${from} RETURNING "id"`)
        return rows.length === 1
      },
      async appendHistory(id, entry) {
        const doc = await payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: true, req })
        const statusHistory = [...(doc.statusHistory ?? []), { ...entry, by: entry.by == null ? null : Number(entry.by), at: entry.at.toISOString() }]
        await payload.update({ collection: 'orders', id, data: { statusHistory }, depth: 0, overrideAccess: true, req })
      },
      // The next number for the year, in one upsert. Its row lock makes a racing payment wait for this
      // transaction, and a rollback undoes the increment, so numbers are never shared or skipped.
      async issueInvoice(id, at) {
        const fy = financialYear(at)
        const { rows } = await db.execute(sql`
          INSERT INTO "invoice_counters" ("financial_year", "last_number") VALUES (${fy}, 1)
          ON CONFLICT ("financial_year") DO UPDATE SET "last_number" = "invoice_counters"."last_number" + 1, "updated_at" = now()
          RETURNING "last_number"`)
        const settings = await payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true, req })
        const data = { invoiceNumber: formatInvoiceNumber(INVOICE_PREFIX, fy, Number(rows[0]?.last_number)), invoicedAt: at.toISOString(), invoiceSeller: sellerSnapshot(settings) }
        await payload.update({ collection: 'orders', id, data, depth: 0, overrideAccess: true, req })
      },
    }
    result = await fn(store, req, (task) => tasks.push(task))
    await commitTransaction(req)
  } catch (error) {
    await killTransaction(req)
    throw error
  }
  for (const task of tasks) await task().catch(() => console.warn('[orders] after-commit task failed'))
  return result
}

// onPaid, held back until the commit.
export const deferred = (afterCommit: (task: () => Promise<void>) => void, onPaid?: Fulfil): Fulfil | undefined =>
  onPaid && (async (id) => afterCommit(() => onPaid(id)))

// pending → paid for an online payment Razorpay has confirmed, inside an open order transaction.
// onPaid (fulfilment) runs once, inside it too.
export async function markPaidInTransaction(
  payload: Payload,
  store: OrderStore,
  req: PayloadRequest,
  orderId: number | string,
  paymentId: string,
  reason: string,
  onPaid?: (orderId: number | string) => Promise<void>,
): Promise<TransitionResult> {
  const res = await transition(store, orderId, 'pending', 'paid', { reason }, { onPaid })
  if (res.ok) {
    await payload.update({ collection: 'orders', id: orderId, data: { providerPaymentId: paymentId, paidAt: new Date().toISOString() }, depth: 0, overrideAccess: true, req })
  }
  return res
}

export function markPaidOnline(payload: Payload, onPaid?: Fulfil) {
  return (orderId: number | string, paymentId: string, reason = 'razorpay payment confirmed'): Promise<TransitionResult> =>
    withOrderTransaction(payload, (store, req, afterCommit) =>
      markPaidInTransaction(payload, store, req, orderId, paymentId, reason, deferred(afterCommit, onPaid)),
    )
}

export async function findOrderByRazorpayId(payload: Payload, razorpayOrderId: string, req?: PayloadRequest): Promise<ReconcileOrder | null> {
  const { docs } = await payload.find({ collection: 'orders', where: { providerOrderId: { equals: razorpayOrderId } }, limit: 1, depth: 0, overrideAccess: true, req })
  const o = docs[0]
  return o ? { id: o.id, code: o.code, status: o.status as OrderStatus, totalPaise: o.totalPaise ?? 0, currency: o.currency, providerOrderId: o.providerOrderId ?? null } : null
}

// The order behind a private order link, by the SHA-256 of its token (only the hash is stored).
export async function findOrderByTokenHash(payload: Payload, hash: string): Promise<StatusOrder | null> {
  const { docs } = await payload.find({ collection: 'orders', where: { accessTokenHash: { equals: hash } }, limit: 1, depth: 0, overrideAccess: true })
  const o = docs[0]
  if (!o) return null
  return {
    id: o.id,
    code: o.code,
    status: o.status as OrderStatus,
    paymentChoice: o.paymentChoice,
    providerOrderId: o.providerOrderId ?? null,
    currency: o.currency,
    items: (o.items ?? []).map((i) => ({ title: i.title ?? '', format: i.format ?? 'hardcopy', style: i.style ?? null, quantity: i.quantity ?? 1, linePaise: i.linePaise ?? 0 })),
    subtotalPaise: o.subtotalPaise ?? 0,
    shippingPaise: o.shippingPaise ?? 0,
    totalPaise: o.totalPaise ?? 0,
    hasInvoice: Boolean(o.invoiceNumber),
  }
}

// A staff action's change (src/lib/orders/actions.ts): the status move and the action's own fields,
// in one transaction.
export function applyOrderAction(payload: Payload): ActionDeps['apply'] {
  return (id, from, to, meta, fields, onPaid) =>
    withOrderTransaction(payload, async (store, req, afterCommit) => {
      const res = await transition(store, id, from, to, meta, { onPaid: deferred(afterCommit, onPaid) })
      if (res.ok && Object.keys(fields).length) await payload.update({ collection: 'orders', id, data: fields, depth: 0, overrideAccess: true, req })
      return res
    })
}

export async function findActionOrder(payload: Payload, id: number | string): Promise<ActionOrder | null> {
  if (!/^\d{1,12}$/.test(String(id))) return null
  const o = await payload.findByID({ collection: 'orders', id: Number(id), depth: 0, overrideAccess: true, disableErrors: true })
  if (!o) return null
  return {
    id: o.id,
    code: o.code,
    status: o.status as OrderStatus,
    paymentChoice: o.paymentChoice,
    totalPaise: o.totalPaise ?? 0,
    hasHardCopy: (o.items ?? []).some((i) => i.format === 'hardcopy'),
  }
}

// Online orders still pending that were placed before `createdBefore`, oldest first (the reconcile job).
export async function findPendingOnline(payload: Payload, createdBefore: Date): Promise<CronOrder[]> {
  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ status: { equals: 'pending' } }, { paymentChoice: { equals: 'online' } }, { createdAt: { less_than: createdBefore.toISOString() } }] },
    sort: 'createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  return docs.map((o) => ({
    id: o.id,
    code: o.code,
    status: o.status as OrderStatus,
    paymentChoice: o.paymentChoice,
    totalPaise: o.totalPaise ?? 0,
    currency: o.currency,
    providerOrderId: o.providerOrderId ?? null,
    createdAt: o.createdAt,
  }))
}

export const cancelUnpaid = (payload: Payload, id: number | string): Promise<TransitionResult> =>
  withOrderTransaction(payload, (store) => transition(store, id, 'pending', 'cancelled', { reason: 'unpaid after 24 hours' }))

// "Find my order": the ten most recent orders placed with this email (stored lowercase at checkout).
export async function ordersForEmail(payload: Payload, email: string): Promise<{ id: number | string; code: string; language: Locale }[]> {
  const { docs } = await payload.find({ collection: 'orders', where: { email: { equals: email } }, sort: '-createdAt', limit: 10, depth: 0, overrideAccess: true })
  return docs.map((o) => ({ id: o.id, code: o.code, language: o.language ?? 'en' }))
}

// A fresh private link for an order. Only the new token's hash is stored, so the old link stops working.
export async function rotateOrderToken(payload: Payload, id: number | string): Promise<string> {
  const token = newToken()
  await payload.update({ collection: 'orders', id, data: { accessTokenHash: hashToken(token) }, depth: 0, overrideAccess: true })
  return token
}

// A fresh private invoice link (plan R6 step 9). Only the new token's hash is stored, so the previous
// invoice link stops working; the order link is untouched.
export async function rotateInvoiceToken(payload: Payload, id: number | string): Promise<string> {
  const token = newToken()
  await payload.update({ collection: 'orders', id, data: { invoiceTokenHash: hashToken(token) }, depth: 0, overrideAccess: true })
  return token
}
