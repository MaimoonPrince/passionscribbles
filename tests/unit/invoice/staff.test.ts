import { describe, expect, it, vi } from 'vitest'

import type { InvoiceSource } from '@/lib/invoice/model'
import { canPrintOrder, staffInvoice } from '@/lib/invoice/staff'
import { orderPageHeaders, staffPageHeaders } from '@/lib/security-headers'

// The staff print page, /[lang]/staff/orders/<id>/print (plan R6 step 10): the full sheet with the
// cut line and both labels, for the Owner and Fulfilment staff only.
const seller = { name: 'Seller Name', addressLine1: 'Door 1, Street', addressLine2: null, city: 'Chennai', state: 'Tamil Nadu', pin: '600037', phone: '919800000001', email: null }
const source: InvoiceSource = {
  code: 'PS-1042',
  status: 'paid',
  paymentChoice: 'whatsapp',
  providerPaymentId: null,
  upiReference: '412345678901',
  invoiceNumber: 'PS/26-27/0001',
  invoicedAt: '2026-11-14T06:00:00.000Z',
  invoiceSeller: seller,
  items: [{ title: 'Workbook', format: 'hardcopy', style: null, quantity: 1, unitPaise: 180000, linePaise: 180000 }],
  subtotalPaise: 180000,
  shippingPaise: 18000,
  totalPaise: 198000,
  name: 'Customer Name',
  phone: '919876543210',
  email: 'parent@example.com',
  address: { line1: 'Flat 2', line2: null, city: 'Chennai', state: 'Tamil Nadu', pin: '600040' },
}

const staff = (role: string, collection = 'users') => ({ id: 1, role, collection })

describe('canPrintOrder', () => {
  it.each([
    ['owner', true],
    ['fulfilment', true],
    ['editor', false],
  ])('a %s: %s', (role, allowed) => {
    expect(canPrintOrder(staff(role))).toBe(allowed)
  })

  it('nobody signed in, an account without a role, or an account outside the staff collection: no', () => {
    expect(canPrintOrder(null)).toBe(false)
    expect(canPrintOrder({ id: 1, collection: 'users' })).toBe(false)
    expect(canPrintOrder(staff('owner', 'customers'))).toBe(false)
  })
})

describe('staffInvoice', () => {
  const findById = vi.fn(async (id: string) => (id === '7' ? source : null))

  it('gives Fulfilment the full sheet: invoice and both labels', async () => {
    const res = await staffInvoice('7', { user: staff('fulfilment'), findById })
    expect(res.ok && res.invoice.labels?.to.pin).toBe('600040')
    expect(res.ok && res.sellerMissing).toBe(false)
    expect(res.ok && res.labelTooLong).toBe(false)
  })

  it('warns when an address is too long for the TO label even at the smallest size', async () => {
    const long = vi.fn(async () => ({ ...source, name: 'A'.repeat(80), address: { line1: 'B'.repeat(100), line2: 'C'.repeat(100), city: 'D'.repeat(50), state: 'Tamil Nadu', pin: '600040' } }))
    const res = await staffInvoice('7', { user: staff('owner'), findById: long })
    expect(res.ok && res.labelTooLong).toBe(true)
  })

  it('an editor or a visitor is told nothing, and the order is never even looked up', async () => {
    const lookup = vi.fn(async () => source)
    expect(await staffInvoice('7', { user: staff('editor'), findById: lookup })).toEqual({ ok: false, reason: 'not_found' })
    expect(await staffInvoice('7', { user: null, findById: lookup })).toEqual({ ok: false, reason: 'not_found' })
    expect(lookup).not.toHaveBeenCalled()
  })

  it.each(['8', 'abc', '7;DROP', '', '1e3'])('an unknown or malformed order id (%s) is not found', async (id) => {
    expect(await staffInvoice(id, { user: staff('owner'), findById })).toEqual({ ok: false, reason: 'not_found' })
  })

  it('an order not yet paid has no invoice to print', async () => {
    const pending = vi.fn(async () => ({ ...source, status: 'pending' as const, invoiceNumber: null, invoicedAt: null }))
    expect(await staffInvoice('7', { user: staff('owner'), findById: pending })).toEqual({ ok: false, reason: 'not_found' })
  })

  it('stored sums that disagree are shown to staff as a problem, not printed', async () => {
    const broken = vi.fn(async () => ({ ...source, totalPaise: 1 }))
    expect(await staffInvoice('7', { user: staff('owner'), findById: broken })).toEqual({ ok: false, reason: 'total_mismatch' })
  })

  it('warns when the seller details were empty at payment', async () => {
    const blank = vi.fn(async () => ({ ...source, invoiceSeller: null }))
    const res = await staffInvoice('7', { user: staff('owner'), findById: blank })
    expect(res.ok && res.sellerMissing).toBe(true)
  })
})

describe('staff page headers', () => {
  it('are the private order page headers: no referrer, never indexed', () => {
    expect(staffPageHeaders).toEqual(orderPageHeaders)
  })
})
