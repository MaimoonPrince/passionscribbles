import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { findInvoiceByTokenHash } from '@/lib/invoice/load'
import { markPaidOnline, rotateInvoiceToken, withOrderTransaction } from '@/lib/orders/db'
import { transition } from '@/lib/orders/state'
import type { NewOrder } from '@/lib/orders/create'
import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'

// Invoice numbers in Postgres (docs/05 8.4; plan R6 step 5). Runs in CI only, on the throwaway
// database. Each test pays "in" its own far-future financial year (through `now`), so the counters
// never collide with other tests running at the same time.
let payload: Payload

const orderData = async (): Promise<NewOrder> => ({
    status: 'pending',
    paymentChoice: 'whatsapp',
    currency: 'INR',
    items: [{ productId: '1', variantId: 'v1', title: 'Int Test Workbook', label: 'Hard copy', format: 'hardcopy', style: null, unitPaise: 180000, quantity: 1, linePaise: 180000 }],
    subtotalPaise: 180000,
    shippingPaise: 18000,
    totalPaise: 198000,
    name: 'Int Test',
    phone: '919800000000',
    email: 'int-invoice@example.com',
    address: { line1: 'Door 1, Test Street', line2: '', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
    country: 'IN',
    language: 'en',
    consentAt: new Date().toISOString(),
    consentTextVersion: 'test',
    accessTokenHash: hashToken(newToken()),
  })
const newOrder = async () => insertOrder(payload)(await orderData())

// Marks an order paid as if at `when` (the financial year comes from the payment time).
const payAt = (id: number | string, when: string) =>
  withOrderTransaction(payload, (store) => transition(store, id, 'pending', 'paid', { reason: 'int test' }, { now: () => new Date(when) }))

const invoiceOf = async (id: number | string) => {
  const o = await payload.findByID({ collection: 'orders', id, overrideAccess: true, depth: 0 })
  return { number: o.invoiceNumber ?? null, at: o.invoicedAt ?? null, seller: o.invoiceSeller as Record<string, unknown> | null }
}

describe('invoice numbers in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  // Eight, not more: each payment holds one of the pool's ten connections while it waits for the counter.
  it('eight orders paid at the same moment get eight different, consecutive numbers', async () => {
    const orders = await Promise.all(Array.from({ length: 8 }, () => newOrder()))
    const results = await Promise.all(orders.map((o) => payAt(o.id, '2040-06-01T06:00:00Z')))
    expect(results.every((r) => r.ok)).toBe(true)
    const numbers = (await Promise.all(orders.map((o) => invoiceOf(o.id)))).map((i) => i.number).sort()
    expect(numbers).toEqual(Array.from({ length: 8 }, (_, i) => `PS/40-41/${String(i + 1).padStart(4, '0')}`))
  })

  it('one order paid three times at once (webhook, verify, reconcile) gets one number', async () => {
    const { id } = await newOrder()
    const results = await Promise.all([1, 2, 3].map(() => payAt(id, '2042-06-01T06:00:00Z')))
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect((await invoiceOf(id)).number).toBe('PS/42-43/0001')
    const { docs } = await payload.find({ collection: 'invoice-counters', where: { financialYear: { equals: '42-43' } }, overrideAccess: true })
    expect(Number(docs[0]?.lastNumber)).toBe(1)
  })

  it('a payment that is rolled back gives its number back, so the next payment has no gap', async () => {
    const a = await newOrder()
    const b = await newOrder()
    await expect(
      withOrderTransaction(payload, async (store) => {
        await transition(store, a.id, 'pending', 'paid', { reason: 'int test' }, { now: () => new Date('2043-06-01T06:00:00Z') })
        throw new Error('broke after the number was taken')
      }),
    ).rejects.toThrow('broke after')
    expect(await invoiceOf(a.id)).toMatchObject({ number: null })
    await payAt(b.id, '2043-06-01T06:00:00Z')
    expect((await invoiceOf(b.id)).number).toBe('PS/43-44/0001')
  })

  it('a cancelled order never gets a number', async () => {
    const { id } = await newOrder()
    await withOrderTransaction(payload, (store) => transition(store, id, 'pending', 'cancelled', { reason: 'int test' }))
    expect((await invoiceOf(id)).number).toBeNull()
  })

  it('31 March and 1 April in India start separate series at 0001', async () => {
    const march = await newOrder()
    const april = await newOrder()
    await payAt(march.id, '2045-03-31T18:29:00Z') // 31 Mar 23:59 IST
    await payAt(april.id, '2045-03-31T18:31:00Z') // 1 Apr 00:01 IST, still 31 Mar in UTC
    expect((await invoiceOf(march.id)).number).toBe('PS/44-45/0001')
    expect((await invoiceOf(april.id)).number).toBe('PS/45-46/0001')
  })

  it('the online payment path issues a number too, with the payment time as the invoice date', async () => {
    const { id } = await newOrder()
    const before = Date.now()
    await markPaidOnline(payload)(id, 'pay_INV')
    const inv = await invoiceOf(id)
    expect(inv.number).toMatch(/^PS\/\d\d-\d\d\/\d{4,}$/)
    expect(new Date(String(inv.at)).getTime()).toBeGreaterThanOrEqual(before - 1000)
  })

  it('the seller details are frozen at payment: editing Settings later never changes an issued invoice', async () => {
    const old = await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })
    await payload.updateGlobal({ slug: 'settings', data: { sellerName: 'Seller Before', city: 'Chennai' }, overrideAccess: true })
    const { id } = await newOrder()
    await payAt(id, '2046-06-01T06:00:00Z')
    await payload.updateGlobal({ slug: 'settings', data: { sellerName: 'Seller After', city: 'Madurai' }, overrideAccess: true })
    expect((await invoiceOf(id)).seller).toMatchObject({ name: 'Seller Before', city: 'Chennai' })
    await payload.updateGlobal({ slug: 'settings', data: { sellerName: old.sellerName ?? null, city: old.city ?? null }, overrideAccess: true })
  })
})

describe('the private invoice link', () => {
  beforeAll(async () => {
    payload = payload ?? (await getPayload({ config: await config }))
  })

  it('a new invoice link replaces the old one; the order link keeps opening the invoice', async () => {
    const orderToken = newToken()
    const { id } = await insertOrder(payload)({ ...(await orderData()), accessTokenHash: hashToken(orderToken) })
    await payAt(id, '2047-06-01T06:00:00Z')
    const first = await rotateInvoiceToken(payload, id)
    expect((await findInvoiceByTokenHash(payload, hashToken(first)))?.code).toBeDefined()
    const second = await rotateInvoiceToken(payload, id)
    expect(await findInvoiceByTokenHash(payload, hashToken(first))).toBeNull()
    expect((await findInvoiceByTokenHash(payload, hashToken(second)))?.invoiceNumber).toBe('PS/47-48/0001')
    expect((await findInvoiceByTokenHash(payload, hashToken(orderToken)))?.invoiceNumber).toBe('PS/47-48/0001')
  })

  it("one order's links never open another order's invoice", async () => {
    const a = await newOrder()
    const b = await newOrder()
    await payAt(a.id, '2048-06-01T06:00:00Z')
    await payAt(b.id, '2048-06-01T06:00:00Z')
    const tokenA = await rotateInvoiceToken(payload, a.id)
    expect((await findInvoiceByTokenHash(payload, hashToken(tokenA)))?.code).toBe(a.code)
  })
})
