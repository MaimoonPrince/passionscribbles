import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'
import { dbWebhookStore } from '@/lib/payments/webhook-store'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload

describe('webhook events in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('two deliveries of the same event at once: one is processed, one is a duplicate, fulfilment runs once', async () => {
    const providerOrderId = `order_int${Date.now()}`
    const { id } = await insertOrder(payload)({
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
    await payload.update({ collection: 'orders', id, data: { providerOrderId }, overrideAccess: true })

    let fulfilled = 0
    const store = dbWebhookStore(payload, async () => {
      fulfilled++
    })
    const eventId = `evt_int${Date.now()}`
    const deliver = () =>
      store.once({ provider: 'razorpay', eventId, type: 'payment.captured' }, async (tx) => {
        const order = await tx.findOrder(providerOrderId)
        const res = await tx.markPaid(order!.id, 'pay_Int1')
        return { result: res.ok ? 'processed' : 'ignored', orderId: order!.id }
      })

    const results = await Promise.all([deliver(), deliver()])
    expect(results.sort()).toEqual(['duplicate', 'processed'])
    expect(fulfilled).toBe(1)

    const events = await payload.find({ collection: 'payment-events', where: { eventId: { equals: eventId } }, overrideAccess: true })
    expect(events.totalDocs).toBe(1)
    expect(events.docs[0]).toMatchObject({ result: 'processed', type: 'payment.captured' })
    const saved = await payload.findByID({ collection: 'orders', id, overrideAccess: true })
    expect(saved).toMatchObject({ status: 'paid', providerPaymentId: 'pay_Int1' })
  })
})
