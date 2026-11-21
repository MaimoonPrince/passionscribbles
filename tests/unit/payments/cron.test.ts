import { describe, expect, it, vi } from 'vitest'

import { handleReconcileCron, type CronDeps, type CronOrder } from '@/lib/payments/cron'

const SECRET = 'cron-test-secret-0123456789'
const now = new Date('2026-11-22T12:00:00Z')
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString()

const order = (id: number, createdAt: string, extra: Partial<CronOrder> = {}): CronOrder => ({
  id,
  code: `PS-${1000 + id}`,
  status: 'pending',
  paymentChoice: 'online',
  totalPaise: 198000,
  currency: 'INR',
  providerOrderId: `order_${id}`,
  createdAt,
  ...extra,
})

function deps(orders: CronOrder[], results: Record<number, string | Error> = {}, overrides: Partial<CronDeps> = {}) {
  const d: CronDeps = {
    secret: SECRET,
    now: () => now,
    pendingOnline: vi.fn(async () => orders),
    reconcile: vi.fn(async (o: CronOrder) => {
      const r = results[Number(o.id)] ?? 'not_captured'
      if (r instanceof Error) throw r
      return r as never
    }),
    cancel: vi.fn(async () => ({ ok: true as const })),
    pruneRateLimits: vi.fn(async () => 7),
    log: vi.fn(),
    ...overrides,
  }
  return d
}
const run = async (d: CronDeps, auth: string | null = `Bearer ${SECRET}`) => {
  const res = await handleReconcileCron(auth, d)
  return { status: res.status, body: await res.json() }
}

describe('GET /api/cron/reconcile', () => {
  it.each([
    ['no Authorization header', null],
    ['a wrong secret', 'Bearer not-the-secret'],
    ['the secret without "Bearer"', SECRET],
  ])('refuses %s with 401 and touches nothing', async (_name, auth) => {
    const d = deps([order(1, hoursAgo(30))])
    expect((await run(d, auth)).status).toBe(401)
    expect(d.pendingOnline).not.toHaveBeenCalled()
  })

  it('answers 503 while CRON_SECRET is not set', async () => {
    expect((await run(deps([], {}, { secret: null }))).status).toBe(503)
  })

  it('looks only at online orders pending for more than 10 minutes', async () => {
    const d = deps([])
    await run(d)
    expect(d.pendingOnline).toHaveBeenCalledWith(new Date(now.getTime() - 10 * 60_000))
  })

  it('marks paid what Razorpay captured (a missed webhook), cancels what stayed unpaid for 24 hours, keeps the rest', async () => {
    const d = deps([order(1, hoursAgo(2)), order(2, hoursAgo(30)), order(3, hoursAgo(2))], { 1: 'paid', 2: 'not_captured', 3: 'not_captured' })
    expect(await run(d)).toEqual({ status: 200, body: { checked: 3, paid: 1, cancelled: 1, pruned: 7 } })
    expect(d.cancel).toHaveBeenCalledTimes(1)
    expect(d.cancel).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
  })

  it('never cancels an order Razorpay captured, however old', async () => {
    const d = deps([order(1, hoursAgo(48))], { 1: 'paid' })
    await run(d)
    expect(d.cancel).not.toHaveBeenCalled()
  })

  it('cancels an old order that never got a Razorpay order (checkout could not start one)', async () => {
    const d = deps([order(1, hoursAgo(30), { providerOrderId: null })], { 1: 'wrong_order' })
    expect((await run(d)).body).toMatchObject({ cancelled: 1 })
  })

  it.each(['not_found', 'amount_mismatch'])('does not cancel when Razorpay cannot vouch it is unpaid (%s)', async (result) => {
    const d = deps([order(1, hoursAgo(30))], { 1: result })
    await run(d)
    expect(d.cancel).not.toHaveBeenCalled()
  })

  it('a Razorpay error on one order is logged by code, not cancelled, and the others still run', async () => {
    const d = deps([order(1, hoursAgo(30)), order(2, hoursAgo(30))], { 1: new Error('razorpay fetch order payments failed (500)') })
    expect((await run(d)).body).toMatchObject({ checked: 2, cancelled: 1 })
    expect(d.cancel).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
    expect(d.log).toHaveBeenCalledWith('[cron] could not check PS-1001')
  })

  it('never touches a Pay on WhatsApp order, even if one is handed to it', async () => {
    const d = deps([order(1, hoursAgo(72), { paymentChoice: 'whatsapp', providerOrderId: null })])
    expect((await run(d)).body).toMatchObject({ checked: 0, cancelled: 0 })
    expect(d.reconcile).not.toHaveBeenCalled()
    expect(d.cancel).not.toHaveBeenCalled()
  })

  it('clears rate-limit counters whose window has ended', async () => {
    const d = deps([])
    await run(d)
    expect(d.pruneRateLimits).toHaveBeenCalledWith(now)
  })
})
