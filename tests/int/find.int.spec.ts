import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { findOrderByTokenHash, ordersForEmail, rotateOrderToken } from '@/lib/orders/db'
import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload

describe('find my order in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('finds the orders for an email, and a fresh link replaces the old one', async () => {
    const email = `find-${Date.now()}@example.com`
    const oldToken = newToken()
    const { id, code } = await insertOrder(payload)({
      status: 'pending',
      paymentChoice: 'whatsapp',
      currency: 'INR',
      items: [{ productId: '1', variantId: 'v1', title: 'Int Test Workbook', label: 'PDF', format: 'pdf', style: null, unitPaise: 10000, quantity: 1, linePaise: 10000 }],
      subtotalPaise: 10000,
      shippingPaise: 0,
      totalPaise: 10000,
      name: 'Int Test',
      phone: '919800000000',
      email,
      country: 'IN',
      language: 'ta',
      consentAt: new Date().toISOString(),
      consentTextVersion: 'test',
      accessTokenHash: hashToken(oldToken),
    })

    expect(await ordersForEmail(payload, email)).toEqual([{ id, code, language: 'ta' }])
    expect(await ordersForEmail(payload, 'nobody@example.com')).toEqual([])

    const fresh = await rotateOrderToken(payload, id)
    expect(fresh).not.toBe(oldToken)
    expect(await findOrderByTokenHash(payload, hashToken(oldToken))).toBeNull()
    expect((await findOrderByTokenHash(payload, hashToken(fresh)))?.code).toBe(code)
  })
})
