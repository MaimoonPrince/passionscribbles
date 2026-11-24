import { describe, expect, it, vi } from 'vitest'

import { customerInvoice, type CustomerInvoiceDeps } from '@/lib/invoice/customer'
import { invoiceSourceFrom } from '@/lib/invoice/load'
import type { InvoiceSource } from '@/lib/invoice/model'
import { hashToken } from '@/lib/orders/token'
import type { Order } from '@/payload-types'

// The customer's invoice page (plan R6 step 8): /[lang]/order/<token>/invoice, where the token is
// either the order link or the invoice link. Only the SHA-256 of each is stored.
const TOKEN_A = 'k3J9xq2N8vR4mT6pW1yZ5aB7cD0eF2gH4iJ6kL8mN0o'
const TOKEN_B = 'Zz9xq2N8vR4mT6pW1yZ5aB7cD0eF2gH4iJ6kL8mN0oQ'

const source = (code: string, over: Partial<InvoiceSource> = {}): InvoiceSource => ({
  code,
  status: 'paid',
  paymentChoice: 'online',
  providerPaymentId: `pay_${code}`,
  upiReference: null,
  invoiceNumber: `PS/26-27/${code.slice(-4)}`,
  invoicedAt: '2026-11-14T06:00:00.000Z',
  invoiceSeller: null,
  items: [{ title: 'Workbook', format: 'hardcopy', style: null, quantity: 1, unitPaise: 180000, linePaise: 180000 }],
  subtotalPaise: 180000,
  shippingPaise: 18000,
  totalPaise: 198000,
  name: `Customer ${code}`,
  phone: '919876543210',
  email: 'parent@example.com',
  address: { line1: 'Flat 2', line2: null, city: 'Chennai', state: 'Tamil Nadu', pin: '600040' },
  ...over,
})

function deps(byHash: Record<string, InvoiceSource>, over: Partial<CustomerInvoiceDeps> = {}): CustomerInvoiceDeps {
  return {
    rateLimit: vi.fn(async () => ({ ok: true as const })),
    findByTokenHash: vi.fn(async (hash: string) => byHash[hash] ?? null),
    log: vi.fn(),
    ...over,
  }
}

describe('customerInvoice', () => {
  const stores = { [hashToken(TOKEN_A)]: source('PS-1001'), [hashToken(TOKEN_B)]: source('PS-1002') }

  it("each token opens its own order's invoice and never another's", async () => {
    const a = await customerInvoice(TOKEN_A, deps(stores))
    const b = await customerInvoice(TOKEN_B, deps(stores))
    expect(a.ok && a.invoice.orderCode).toBe('PS-1001')
    expect(b.ok && b.invoice.orderCode).toBe('PS-1002')
    expect(JSON.stringify(a)).not.toContain('PS-1002')
  })

  it('looks the order up by the hash of the token, never the token itself', async () => {
    const d = deps(stores)
    await customerInvoice(TOKEN_A, d)
    expect(d.findByTokenHash).toHaveBeenCalledWith(hashToken(TOKEN_A))
  })

  it("is the customer's copy: no labels, no phone, no email", async () => {
    const res = await customerInvoice(TOKEN_A, deps(stores))
    expect(res.ok && res.invoice.labels).toBeNull()
    expect(JSON.stringify(res)).not.toMatch(/9876543210|parent@example\.com/)
  })

  it.each([
    ['an unknown token', 'Qq9xq2N8vR4mT6pW1yZ5aB7cD0eF2gH4iJ6kL8mN0oQ'],
    ['a malformed token', 'not a token!'],
    ['a short token', 'abc'],
  ])('%s is not found', async (_name, token) => {
    expect(await customerInvoice(token, deps(stores))).toEqual({ ok: false, reason: 'not_found' })
  })

  it('a pending or cancelled order has no invoice yet: not found', async () => {
    for (const status of ['pending', 'cancelled'] as const) {
      const res = await customerInvoice(TOKEN_A, deps({ [hashToken(TOKEN_A)]: source('PS-1001', { status, invoiceNumber: null, invoicedAt: null }) }))
      expect(res).toEqual({ ok: false, reason: 'not_found' })
    }
  })

  it('an invoice whose stored sums disagree is not shown, and only the order code is logged', async () => {
    const d = deps({ [hashToken(TOKEN_A)]: source('PS-1001', { totalPaise: 1 }) })
    expect(await customerInvoice(TOKEN_A, d)).toEqual({ ok: false, reason: 'not_found' })
    expect(d.log).toHaveBeenCalledWith('[invoice] refused for PS-1001: total_mismatch')
  })

  it('is rate-limited before any lookup', async () => {
    const d = deps(stores, { rateLimit: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 60 })) })
    expect(await customerInvoice(TOKEN_A, d)).toEqual({ ok: false, reason: 'rate_limited' })
    expect(d.findByTokenHash).not.toHaveBeenCalled()
  })
})

describe('invoiceSourceFrom (the database row → what the invoice may use)', () => {
  const row = {
    id: 7,
    code: 'PS-1007',
    status: 'paid',
    paymentChoice: 'whatsapp',
    providerPaymentId: null,
    upiReference: '412345678901',
    invoiceNumber: 'PS/26-27/0007',
    invoicedAt: '2026-11-14T06:00:00.000Z',
    invoiceSeller: { name: 'Seller', addressLine1: null, addressLine2: null, city: null, state: null, pin: null, phone: null, email: null },
    items: [{ title: 'Workbook', label: 'internal', format: 'pdf', style: null, unitPaise: 49900, quantity: 1, linePaise: 49900, productId: '1', variantId: 'v' }],
    subtotalPaise: 49900,
    shippingPaise: 0,
    totalPaise: 49900,
    name: 'Customer',
    phone: '919876543210',
    email: 'parent@example.com',
    address: { line1: null, line2: null, city: null, state: null, pin: null },
    accessTokenHash: 'secret-hash-a',
    invoiceTokenHash: 'secret-hash-b',
    statusHistory: [{ from: 'pending', to: 'paid', reason: 'marked paid (UPI)' }],
  } as unknown as Order

  it('picks the invoice fields, and an empty address group becomes no address', () => {
    const s = invoiceSourceFrom(row)
    expect(s.address).toBeNull()
    expect(s.upiReference).toBe('412345678901')
    expect(s.items).toEqual([{ title: 'Workbook', format: 'pdf', style: null, quantity: 1, unitPaise: 49900, linePaise: 49900 }])
    expect(JSON.stringify(s)).not.toMatch(/secret-hash|statusHistory|internal/)
  })
})
