import { describe, expect, it } from 'vitest'

import { InvoiceError, toInvoice, type InvoiceSource } from '@/lib/invoice/model'

// What an invoice shows (docs/05 8.4; plan R6 step 6). Everything comes from the stored order: the
// numbers frozen at checkout and payment, never current prices.
const seller = { name: 'Seller Name', addressLine1: 'Door 1, Street', addressLine2: null, city: 'Chennai', state: 'Tamil Nadu', pin: '600037', phone: '919800000001', email: 'hello@example.com' }

const order = (over: Partial<InvoiceSource> = {}): InvoiceSource => ({
  code: 'PS-1042',
  status: 'paid',
  paymentChoice: 'online',
  providerPaymentId: 'pay_ABC123',
  upiReference: null,
  invoiceNumber: 'PS/26-27/0001',
  invoicedAt: '2026-11-14T06:00:00.000Z',
  invoiceSeller: seller,
  items: [
    { title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 2, unitPaise: 180000, linePaise: 360000 },
    { title: 'Tamil Handwriting Workbook', format: 'pdf', style: null, quantity: 1, unitPaise: 49900, linePaise: 49900 },
  ],
  subtotalPaise: 409900,
  shippingPaise: 18000,
  totalPaise: 427900,
  name: 'Customer Name',
  phone: '919876543210',
  email: 'parent@example.com',
  address: { line1: 'Flat 2, Lake View', line2: 'Anna Nagar', city: 'Chennai', state: 'Tamil Nadu', pin: '600040' },
  ...over,
})

describe('toInvoice: the amounts come only from the stored order', () => {
  it('shows each stored line, the stored totals and the total in words', () => {
    const inv = toInvoice(order(), 'customer')
    expect(inv.number).toBe('PS/26-27/0001')
    expect(inv.date).toBe('14 Nov 2026')
    expect(inv.orderCode).toBe('PS-1042')
    expect(inv.items).toEqual([
      { title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 2, unitPaise: 180000, linePaise: 360000 },
      { title: 'Tamil Handwriting Workbook', format: 'pdf', style: null, quantity: 1, unitPaise: 49900, linePaise: 49900 },
    ])
    expect(inv.subtotalPaise).toBe(409900)
    expect(inv.shippingPaise).toBe(18000)
    expect(inv.totalPaise).toBe(427900)
    expect(inv.totalInWords).toBe('Rupees four thousand two hundred and seventy-nine only')
  })

  it('a later catalogue price change cannot reach an invoice: it takes no product or price input', () => {
    // The order was placed at ₹1,800; whatever the workbook costs today, the invoice shows ₹1,800.
    expect(toInvoice.length).toBe(2)
    expect(toInvoice(order(), 'staff').items[0].unitPaise).toBe(180000)
  })

  it.each([
    ['a line that is not unit × quantity', { items: [{ title: 'X', format: 'pdf' as const, style: null, quantity: 2, unitPaise: 100, linePaise: 300 }], subtotalPaise: 300, shippingPaise: 0, totalPaise: 300 }, 'line_mismatch'],
    ['a subtotal that is not the sum of the lines', { subtotalPaise: 409901, totalPaise: 427901 }, 'subtotal_mismatch'],
    ['a total that is not subtotal + shipping', { totalPaise: 427800 }, 'total_mismatch'],
    ['an order with no invoice number', { invoiceNumber: null }, 'not_invoiced'],
    ['an order with no invoice date', { invoicedAt: null }, 'not_invoiced'],
    ['a pending order', { status: 'pending' as const }, 'not_invoiced'],
    ['a cancelled order', { status: 'cancelled' as const }, 'not_invoiced'],
    ['an order with no items', { items: [], subtotalPaise: 0, shippingPaise: 0, totalPaise: 0 }, 'line_mismatch'],
    ['an amount that is not whole paise', { shippingPaise: 18000.5, totalPaise: 427900.5 }, 'not_whole_paise'],
  ])('refuses %s', (_name, over, code) => {
    expect(() => toInvoice(order(over as Partial<InvoiceSource>), 'staff')).toThrow(InvoiceError)
    try {
      toInvoice(order(over as Partial<InvoiceSource>), 'staff')
    } catch (e) {
      expect((e as InvoiceError).code).toBe(code)
    }
  })

  it('a refunded, shipped or delivered order keeps its invoice and number', () => {
    for (const status of ['shipped', 'delivered', 'refunded'] as const) expect(toInvoice(order({ status }), 'customer').number).toBe('PS/26-27/0001')
  })
})

describe('toInvoice: payment line', () => {
  it('online: Razorpay with the payment ID', () => {
    expect(toInvoice(order(), 'customer').payment).toEqual({ method: 'online', reference: 'pay_ABC123' })
  })

  it("UPI on WhatsApp: the customer's UPI reference, never the seller's UPI or bank details", () => {
    expect(toInvoice(order({ paymentChoice: 'whatsapp', providerPaymentId: null, upiReference: '412345678901' }), 'customer').payment).toEqual({
      method: 'upi',
      reference: '412345678901',
    })
  })
})

describe('toInvoice: who sees what', () => {
  it('Bill to is the name and postal address: no phone or email', () => {
    const inv = toInvoice(order(), 'customer')
    expect(inv.billTo).toEqual({ name: 'Customer Name', lines: ['Flat 2, Lake View', 'Anna Nagar', 'Chennai, Tamil Nadu 600040'] })
    const shown = JSON.stringify(inv)
    expect(shown).not.toContain('9876543210')
    expect(shown).not.toContain('parent@example.com')
  })

  it("the customer's copy has no labels", () => {
    expect(toInvoice(order(), 'customer').labels).toBeNull()
  })

  it('the staff copy of a hard-copy order has both labels', () => {
    expect(toInvoice(order(), 'staff').labels).toEqual({
      from: seller,
      to: { name: 'Customer Name', lines: ['Flat 2, Lake View', 'Anna Nagar', 'Chennai, Tamil Nadu'], pin: '600040', phone: '919876543210' },
      orderCode: 'PS-1042',
    })
  })

  it('a PDF-only order has no labels, and Bill to is the name only', () => {
    const pdfOnly = order({
      items: [{ title: 'Tamil Handwriting Workbook', format: 'pdf', style: null, quantity: 1, unitPaise: 49900, linePaise: 49900 }],
      subtotalPaise: 49900,
      shippingPaise: 0,
      totalPaise: 49900,
      address: null,
    })
    expect(toInvoice(pdfOnly, 'staff').labels).toBeNull()
    expect(toInvoice(pdfOnly, 'customer').billTo).toEqual({ name: 'Customer Name', lines: [] })
  })

  it('an empty address line is left out', () => {
    const inv = toInvoice(order({ address: { line1: 'Flat 2', line2: '', city: 'Chennai', state: 'Tamil Nadu', pin: '600040' } }), 'staff')
    expect(inv.billTo.lines).toEqual(['Flat 2', 'Chennai, Tamil Nadu 600040'])
    expect(inv.labels?.to.lines).toEqual(['Flat 2', 'Chennai, Tamil Nadu'])
  })

  it('shows exactly these fields and nothing else from the order', () => {
    expect(Object.keys(toInvoice(order(), 'staff')).sort()).toEqual(
      ['billTo', 'date', 'items', 'labels', 'number', 'orderCode', 'payment', 'seller', 'shippingPaise', 'subtotalPaise', 'totalInWords', 'totalPaise'].sort(),
    )
  })

  it('an invoice paid before Settings was filled has empty seller details, not a crash', () => {
    expect(toInvoice(order({ invoiceSeller: null }), 'staff').seller).toEqual({
      name: null, addressLine1: null, addressLine2: null, city: null, state: null, pin: null, phone: null, email: null,
    })
  })
})
