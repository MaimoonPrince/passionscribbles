import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'

import type { CatalogueVariant, VariantLookup } from '@/lib/checkout/price'
import { CONSENT_TEXT_VERSION, INDIAN_STATES } from '@/lib/orders/details'
import { createOrder, orderCode, type CreateDeps, type NewOrder } from '@/lib/orders/create'
import { hashToken } from '@/lib/orders/token'

const catalogue: Record<string, CatalogueVariant> = {
  hc: { productId: 11, productTitle: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy', style: 'slanting', pricePaise: 180000, outOfStock: false },
  pdf: { productId: 12, productTitle: 'Kids Workbook', label: 'PDF', format: 'pdf', style: null, pricePaise: 129900, outOfStock: false },
  gone: { productId: 13, productTitle: 'Old Workbook', label: 'Hard copy', format: 'hardcopy', style: null, pricePaise: 50000, outOfStock: true },
}
const lookup: VariantLookup = async (ids) => new Map(ids.filter((id) => id in catalogue).map((id) => [id, catalogue[id]]))
const at = new Date('2026-11-21T10:00:00Z')

function deps(overrides: Partial<CreateDeps> = {}) {
  const stored: NewOrder[] = []
  const d: CreateDeps = {
    lookup,
    shipping: { indiaPaise: 18000 },
    whatsappEnabled: true,
    onlineEnabled: true,
    now: () => at,
    randomToken: () => 'a-random-token-of-32-bytes-in-base64url-form',
    insertOrder: vi.fn(async (data: NewOrder) => {
      stored.push(data)
      return { id: 42, code: orderCode(42) }
    }),
    ...overrides,
  }
  return { d, stored }
}

const address = { line1: 'No. 12, 3rd Street', line2: 'Mogappair West', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' }
const valid = {
  items: [{ variantId: 'hc', quantity: 2 }],
  name: 'Priya Raman',
  phone: '98765 43210',
  email: ' Priya@Example.com ',
  address,
  consent: true,
  paymentChoice: 'online',
  language: 'ta',
}

describe('orderCode', () => {
  it('turns the database id into a code like PS-1042', () => {
    expect(orderCode(1)).toBe('PS-1001')
    expect(orderCode(42)).toBe('PS-1042')
  })
})

describe('createOrder: a guest places an order (no account, no session)', () => {
  it('saves a pending order priced on the server, with consent and only a hash of the token', async () => {
    const { d, stored } = deps()
    const res = await createOrder(valid, d)
    expect(res).toEqual({
      ok: true,
      order: { id: 42, code: 'PS-1042', token: 'a-random-token-of-32-bytes-in-base64url-form', paymentChoice: 'online', totalPaise: 378000, currency: 'INR' },
    })
    expect(stored).toEqual([
      {
        status: 'pending',
        paymentChoice: 'online',
        provider: 'razorpay',
        currency: 'INR',
        items: [{ productId: '11', variantId: 'hc', title: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy', style: 'slanting', unitPaise: 180000, quantity: 2, linePaise: 360000 }],
        subtotalPaise: 360000,
        shippingPaise: 18000,
        totalPaise: 378000,
        name: 'Priya Raman',
        phone: '919876543210',
        email: 'priya@example.com',
        address: { line1: 'No. 12, 3rd Street', line2: 'Mogappair West', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
        country: 'IN',
        language: 'ta',
        consentAt: '2026-11-21T10:00:00.000Z',
        consentTextVersion: CONSENT_TEXT_VERSION,
        accessTokenHash: hashToken('a-random-token-of-32-bytes-in-base64url-form'),
      },
    ])
  })

  it('never stores the token itself', async () => {
    const { d, stored } = deps()
    await createOrder(valid, d)
    expect(JSON.stringify(stored)).not.toContain('a-random-token')
    expect(hashToken('x')).toBe(createHash('sha256').update('x').digest('hex'))
  })

  it('ignores any amount, status, code or hash the browser sends', async () => {
    const { d, stored } = deps()
    const tampered = {
      ...valid,
      items: [{ variantId: 'hc', quantity: 2, pricePaise: 1, unitPaise: 1 }],
      totalPaise: 1,
      subtotalPaise: 1,
      shippingPaise: 0,
      status: 'paid',
      code: 'PS-1',
      accessTokenHash: 'mine',
      currency: 'USD',
      customer: 7,
    }
    const res = await createOrder(tampered, d)
    expect(res).toMatchObject({ ok: true, order: { totalPaise: 378000 } })
    expect(stored[0]).toMatchObject({ status: 'pending', totalPaise: 378000, subtotalPaise: 360000, shippingPaise: 18000, currency: 'INR' })
    expect(stored[0].accessTokenHash).not.toBe('mine')
    expect(stored[0]).not.toHaveProperty('code')
    expect(stored[0]).not.toHaveProperty('customer')
  })

  it('a PDF-only order needs no address, and stores none even if one is sent', async () => {
    const { d, stored } = deps()
    const res = await createOrder({ ...valid, items: [{ variantId: 'pdf', quantity: 1 }] }, d)
    expect(res).toMatchObject({ ok: true, order: { totalPaise: 129900 } })
    expect(stored[0]).not.toHaveProperty('address')
    const { d: d2, stored: s2 } = deps()
    const noAddress = { ...valid, items: [{ variantId: 'pdf', quantity: 1 }], address: undefined }
    expect(await createOrder(noAddress, d2)).toMatchObject({ ok: true })
    expect(s2[0]).not.toHaveProperty('address')
  })

  it('a hard copy needs an address', async () => {
    const { d } = deps()
    expect(await createOrder({ ...valid, address: undefined }, d)).toEqual({ ok: false, status: 422, error: 'address_required' })
    expect(d.insertOrder).not.toHaveBeenCalled()
  })

  it('offers Pay on WhatsApp only while the WhatsApp number is set', async () => {
    const off = deps({ whatsappEnabled: false })
    expect(await createOrder({ ...valid, paymentChoice: 'whatsapp' }, off.d)).toEqual({ ok: false, status: 422, error: 'whatsapp_unavailable' })
    const on = deps()
    expect(await createOrder({ ...valid, paymentChoice: 'whatsapp' }, on.d)).toMatchObject({ ok: true, order: { paymentChoice: 'whatsapp' } })
    expect(on.stored[0]).not.toHaveProperty('provider')
  })

  it('offers Pay online only while Razorpay keys are set', async () => {
    const off = deps({ onlineEnabled: false })
    expect(await createOrder(valid, off.d)).toEqual({ ok: false, status: 422, error: 'online_unavailable' })
    expect(off.d.insertOrder).not.toHaveBeenCalled()
  })

  it('passes on a pricing refusal without saving anything', async () => {
    const { d } = deps()
    expect(await createOrder({ ...valid, items: [{ variantId: 'gone', quantity: 1 }] }, d)).toEqual({ ok: false, status: 422, error: 'out_of_stock' })
    expect(d.insertOrder).not.toHaveBeenCalled()
  })

  it.each([
    ['98765 43210', '919876543210'],
    ['+91 98765-43210', '919876543210'],
    ['919876543210', '919876543210'],
    ['+44 7700 900123', '447700900123'],
  ])('stores the WhatsApp number %s as digits with the country code', async (phone, digits) => {
    const { d, stored } = deps()
    await createOrder({ ...valid, phone }, d)
    expect(stored[0].phone).toBe(digits)
  })

  it('knows all 36 states and union territories', () => {
    expect(INDIAN_STATES).toHaveLength(36)
    expect(INDIAN_STATES).toContain('Tamil Nadu')
    expect(INDIAN_STATES).toContain('Puducherry')
  })
})

describe('createOrder: refuses bad details without echoing them back', () => {
  it.each([
    ['name', { name: '' }],
    ['name', { name: 'ப்ரியா' }],
    ['name', { name: 'x'.repeat(81) }],
    ['phone', { phone: '12345' }],
    ['phone', { phone: 'call me' }],
    ['phone', { phone: '5876543210' }],
    ['email', { email: 'not-an-email' }],
    ['address.line1', { address: { ...address, line1: 'எண் 12, தெரு' } }],
    ['address.line1', { address: { ...address, line1: 'Flat 4 🏠' } }],
    ['address.line1', { address: { ...address, line1: '' } }],
    ['address.line2', { address: { ...address, line2: 'मोगप्पैर' } }],
    ['address.city', { address: { ...address, city: '' } }],
    ['address.state', { address: { ...address, state: 'Narnia' } }],
    ['address.pin', { address: { ...address, pin: '60003' } }],
    ['address.pin', { address: { ...address, pin: '060037' } }],
    ['consent', { consent: false }],
    ['consent', { consent: undefined }],
    ['paymentChoice', { paymentChoice: 'cash-on-delivery' }],
    ['language', { language: 'fr' }],
    ['items', { items: [] }],
  ])('refuses a bad %s', async (field, change) => {
    const { d } = deps()
    const res = await createOrder({ ...valid, ...change }, d)
    expect(res).toMatchObject({ ok: false, status: 400, error: 'invalid_request' })
    if (res.ok || res.status !== 400) return
    expect(res.fields).toContain(field)
    for (const v of Object.values(change)) {
      if (typeof v === 'string' && v) expect(JSON.stringify(res)).not.toContain(v)
    }
    expect(d.insertOrder).not.toHaveBeenCalled()
  })

  it.each([undefined, null, 'hello', 42, []])('refuses a body that is not an object (%o)', async (body) => {
    const { d } = deps()
    expect(await createOrder(body, d)).toMatchObject({ ok: false, status: 400, error: 'invalid_request' })
  })
})
