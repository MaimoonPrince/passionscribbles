import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { runOrderAction, type ActionDeps } from '@/lib/orders/actions'
import { applyOrderAction, findActionOrder } from '@/lib/orders/db'
import { insertOrder } from '@/lib/orders/store'
import { hashToken, newToken } from '@/lib/orders/token'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload
let staffId: number

const deps = (user: ActionDeps['user']): ActionDeps => ({
  user,
  sameOrigin: true,
  now: () => new Date(),
  findOrder: (id) => findActionOrder(payload, id),
  apply: applyOrderAction(payload),
  onPaid: async () => {},
})

describe('staff actions on a saved order', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const staff = await payload.create({
      collection: 'users',
      data: { email: `int-staff-${Date.now()}@example.com`, password: 'int-test-only-password-1', role: 'fulfilment' },
      overrideAccess: true,
    })
    staffId = Number(staff.id)
  })

  it('Mark as paid (UPI) refuses a wrong amount, then marks paid with the reference and who did it', async () => {
    const { id } = await insertOrder(payload)({
      status: 'pending',
      paymentChoice: 'whatsapp',
      currency: 'INR',
      items: [{ productId: '1', variantId: 'v1', title: 'Int Test Workbook', label: 'Hard copy', format: 'hardcopy', style: null, unitPaise: 10000, quantity: 1, linePaise: 10000 }],
      subtotalPaise: 10000,
      shippingPaise: 18000,
      totalPaise: 28000,
      name: 'Int Test',
      phone: '919800000000',
      email: 'int-test@example.com',
      address: { line1: 'No. 1, Test Street', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
      country: 'IN',
      language: 'en',
      consentAt: new Date().toISOString(),
      consentTextVersion: 'test',
      accessTokenHash: hashToken(newToken()),
    })
    const user = { id: staffId, role: 'fulfilment' as const }

    expect((await runOrderAction('mark-paid-upi', id, { upiReference: 'UPI123456', amountReceivedPaise: 27000 }, deps(user))).status).toBe(422)
    expect((await payload.findByID({ collection: 'orders', id, overrideAccess: true })).status).toBe('pending')

    expect(await runOrderAction('mark-paid-upi', id, { upiReference: 'UPI123456', amountReceivedPaise: 28000 }, deps(user))).toEqual({ status: 200, body: { status: 'paid' } })
    expect(await runOrderAction('mark-shipped', id, { courier: 'India Post', trackingNumber: 'EM123456789IN' }, deps(user))).toEqual({ status: 200, body: { status: 'shipped' } })

    const saved = await payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: true })
    expect(saved).toMatchObject({ status: 'shipped', upiReference: 'UPI123456', amountReceivedPaise: 28000, courier: 'India Post', trackingNumber: 'EM123456789IN' })
    expect(saved.statusHistory?.map((h) => [h.from, h.to, h.by])).toEqual([
      ['pending', 'paid', staffId],
      ['paid', 'shipped', staffId],
    ])
  })
})
