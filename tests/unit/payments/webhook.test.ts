import { createHmac } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'

import type { ReconcileOrder } from '@/lib/payments/reconcile'
import { handleRazorpayWebhook, type WebhookStore, type WebhookTx } from '@/lib/payments/webhook'

const SECRET = 'test_webhook_secret'
const sign = (body: string, secret = SECRET) => createHmac('sha256', secret).update(body).digest('hex')

const order: ReconcileOrder = { id: 42, code: 'PS-1042', status: 'pending', totalPaise: 198000, currency: 'INR', providerOrderId: 'order_Abc' }
const payment = { id: 'pay_X1', order_id: 'order_Abc', amount: 198000, currency: 'INR', status: 'captured', email: 'priya@example.com', contact: '+919876543210' }
const event = (type: string, entity: Record<string, unknown> = payment, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ entity: 'event', event: type, payload: { payment: { entity }, ...extra } })

// A fake store with the database's rule: an event ID is processed at most once.
function fakeStore(current: ReconcileOrder | null = order) {
  const seen = new Set<string>()
  const tx: WebhookTx = {
    findOrder: vi.fn(async (id: string) => (current && id === current.providerOrderId ? current : null)),
    markPaid: vi.fn(async () => ({ ok: true as const })),
    markRefunded: vi.fn(async () => ({ ok: true as const })),
  }
  const store: WebhookStore = {
    once: vi.fn(async (ev, fn) => {
      if (seen.has(ev.eventId)) return 'duplicate'
      seen.add(ev.eventId)
      return (await fn(tx)).result
    }),
  }
  return { store, tx }
}

async function send(body: string, store: WebhookStore, opts: { signature?: string | null; eventId?: string | null; secret?: string | null } = {}) {
  const headers = new Headers()
  const signature = opts.signature === undefined ? sign(body) : opts.signature
  if (signature !== null) headers.set('x-razorpay-signature', signature)
  const eventId = opts.eventId === undefined ? 'evt_1' : opts.eventId
  if (eventId !== null) headers.set('x-razorpay-event-id', eventId)
  const log = vi.fn()
  const res = await handleRazorpayWebhook(body, headers, { webhookSecret: opts.secret === undefined ? SECRET : opts.secret, store, log })
  return { status: res.status, body: (await res.json()) as Record<string, unknown>, log }
}

describe('POST /api/webhooks/razorpay: the final word on payment', () => {
  it('payment.captured for the right amount marks the order paid', async () => {
    const { store, tx } = fakeStore()
    expect(await send(event('payment.captured'), store)).toMatchObject({ status: 200, body: { result: 'processed' } })
    expect(tx.markPaid).toHaveBeenCalledWith(42, 'pay_X1')
  })

  it('refuses a bad or missing signature with 401 and stores nothing', async () => {
    const { store } = fakeStore()
    expect((await send(event('payment.captured'), store, { signature: sign('other body') })).status).toBe(401)
    expect((await send(event('payment.captured'), store, { signature: sign(event('payment.captured'), 'wrong_secret') })).status).toBe(401)
    expect((await send(event('payment.captured'), store, { signature: null })).status).toBe(401)
    expect(store.once).not.toHaveBeenCalled()
  })

  it('checks the raw body: the same JSON with different spacing fails', async () => {
    const { store } = fakeStore()
    const raw = event('payment.captured')
    const respaced = JSON.stringify(JSON.parse(raw), null, 2)
    expect((await send(respaced, store, { signature: sign(raw) })).status).toBe(401)
    expect(store.once).not.toHaveBeenCalled()
  })

  it('a replayed event (same event ID) answers 200 "duplicate" and fulfils nothing again', async () => {
    const { store, tx } = fakeStore()
    await send(event('payment.captured'), store)
    expect(await send(event('payment.captured'), store)).toMatchObject({ status: 200, body: { result: 'duplicate' } })
    expect(tx.markPaid).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a different amount', { ...payment, amount: 100 }],
    ['a different currency', { ...payment, currency: 'USD' }],
  ])('does not mark paid for %s, and records amount_mismatch', async (_name, entity) => {
    const { store, tx } = fakeStore()
    const res = await send(event('payment.captured', entity), store)
    expect(res).toMatchObject({ status: 200, body: { result: 'amount_mismatch' } })
    expect(tx.markPaid).not.toHaveBeenCalled()
  })

  it('records unknown_order for a Razorpay order that is not ours', async () => {
    const { store, tx } = fakeStore(null)
    expect(await send(event('payment.captured'), store)).toMatchObject({ status: 200, body: { result: 'unknown_order' } })
    expect(tx.markPaid).not.toHaveBeenCalled()
  })

  it('an order already paid (by verify or reconcile) is left alone', async () => {
    const { store, tx } = fakeStore()
    vi.mocked(tx.markPaid).mockResolvedValueOnce({ ok: false, error: 'stale' })
    expect(await send(event('payment.captured'), store)).toMatchObject({ status: 200, body: { result: 'ignored' } })
  })

  it('payment.failed leaves the order pending so the parent can try again', async () => {
    const { store, tx } = fakeStore()
    expect(await send(event('payment.failed', { ...payment, status: 'failed' }), store)).toMatchObject({ status: 200, body: { result: 'ignored' } })
    expect(tx.markPaid).not.toHaveBeenCalled()
    expect(tx.markRefunded).not.toHaveBeenCalled()
  })

  it('refund.processed for the whole total marks the order refunded; a partial refund only logs', async () => {
    const full = fakeStore({ ...order, status: 'paid' })
    const fullBody = event('refund.processed', { ...payment, amount_refunded: 198000 }, { refund: { entity: { id: 'rfnd_1', amount: 198000 } } })
    expect(await send(fullBody, full.store)).toMatchObject({ body: { result: 'processed' } })
    expect(full.tx.markRefunded).toHaveBeenCalledWith(42, 'paid')

    const part = fakeStore({ ...order, status: 'paid' })
    const partBody = event('refund.processed', { ...payment, amount_refunded: 50000 }, { refund: { entity: { id: 'rfnd_2', amount: 50000 } } })
    expect(await send(partBody, part.store, { eventId: 'evt_2' })).toMatchObject({ body: { result: 'ignored' } })
    expect(part.tx.markRefunded).not.toHaveBeenCalled()
  })

  it('an event type we do not handle is acknowledged and ignored', async () => {
    const { store } = fakeStore()
    expect(await send(JSON.stringify({ event: 'order.paid', payload: {} }), store)).toMatchObject({ status: 200, body: { result: 'ignored' } })
  })

  it.each([
    ['no event ID', { eventId: null }],
    ['a malformed event ID', { eventId: "evt'; drop" }],
  ])('answers 400 for %s', async (_name, opts) => {
    const { store } = fakeStore()
    expect((await send(event('payment.captured'), store, opts)).status).toBe(400)
  })

  it('answers 400 for a signed body that is not the expected JSON', async () => {
    const { store } = fakeStore()
    expect((await send('not json', store)).status).toBe(400)
    expect((await send(JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_X1' } } } }), store)).status).toBe(400)
  })

  it('answers 503 while the webhook secret is not set', async () => {
    const { store } = fakeStore()
    expect((await send(event('payment.captured'), store, { secret: null })).status).toBe(503)
  })

  it('logs the event ID, type, order code and result, never the payer’s email or phone', async () => {
    const { store } = fakeStore()
    const { log } = await send(event('payment.captured'), store)
    expect(log).toHaveBeenCalledWith('[webhook] payment.captured evt_1 PS-1042 processed')
    const logged = JSON.stringify(log.mock.calls)
    expect(logged).not.toContain('priya@example.com')
    expect(logged).not.toContain('9876543210')
  })
})
