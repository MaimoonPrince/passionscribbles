import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { markPaidOnline, withOrderTransaction } from '@/lib/orders/db'
import { transition } from '@/lib/orders/state'
import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload

const newOrder = () =>
  insertOrder(payload)({
    status: 'pending',
    paymentChoice: 'online',
    provider: 'razorpay',
    currency: 'INR',
    items: [{ productId: '1', variantId: 'v1', title: 'Int Test Workbook', label: 'PDF', format: 'pdf', style: null, unitPaise: 10000, quantity: 1, linePaise: 10000 }],
    subtotalPaise: 10000,
    shippingPaise: 0,
    totalPaise: 10000,
    name: 'Int Test',
    phone: '919800000000',
    email: 'int-test@example.com',
    country: 'IN',
    language: 'en',
    consentAt: new Date().toISOString(),
    consentTextVersion: 'test',
    accessTokenHash: hashToken(newToken()),
  })

describe('order state in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('two racing pending → paid changes (webhook and reconcile) fulfil exactly once', async () => {
    const { id } = await newOrder()
    let fulfilled = 0
    const markPaid = markPaidOnline(payload, async () => {
      fulfilled++
    })
    const results = await Promise.all([markPaid(id, 'pay_A'), markPaid(id, 'pay_A'), markPaid(id, 'pay_A')])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(fulfilled).toBe(1)
    const saved = await payload.findByID({ collection: 'orders', id, overrideAccess: true })
    expect(saved.status).toBe('paid')
    expect(saved.providerPaymentId).toBe('pay_A')
    expect(saved.statusHistory).toHaveLength(1)
    expect(saved.statusHistory?.[0]).toMatchObject({ from: 'pending', to: 'paid' })
  })

  it('fulfilment (emails) runs only after the change is committed', async () => {
    const { id } = await newOrder()
    let seen: string | undefined
    await markPaidOnline(payload, async (orderId) => {
      // Read outside the transaction: only a committed change is visible here.
      seen = (await payload.findByID({ collection: 'orders', id: orderId, overrideAccess: true })).status
    })(id, 'pay_B')
    expect(seen).toBe('paid')
  })

  it('a failure after the status change rolls the whole change back', async () => {
    const { id } = await newOrder()
    await expect(
      withOrderTransaction(payload, async (store) => {
        await transition(store, id, 'pending', 'paid', { reason: 'test' })
        throw new Error('fulfilment broke')
      }),
    ).rejects.toThrow('fulfilment broke')
    const saved = await payload.findByID({ collection: 'orders', id, overrideAccess: true })
    expect(saved.status).toBe('pending')
    expect(saved.statusHistory ?? []).toHaveLength(0)
  })
})
