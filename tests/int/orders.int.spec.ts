import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { NewOrder } from '@/lib/orders/create'
import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload

const order = (): NewOrder => ({
  status: 'pending',
  paymentChoice: 'whatsapp',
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

describe('saving an order', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('gives each order the code PS-(1000 + id), even when two are saved at once', async () => {
    const [a, b] = await Promise.all([insertOrder(payload)(order()), insertOrder(payload)(order())])
    expect(a.code).toBe(`PS-${1000 + Number(a.id)}`)
    expect(b.code).toBe(`PS-${1000 + Number(b.id)}`)
    expect(a.code).not.toBe(b.code)
    const saved = await payload.findByID({ collection: 'orders', id: a.id, overrideAccess: true })
    expect(saved).toMatchObject({ code: a.code, status: 'pending', totalPaise: 10000 })
  })
})
