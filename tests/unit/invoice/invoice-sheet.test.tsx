import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { InvoiceSheet } from '@/components/invoice/invoice-sheet'
import { invoiceCopy } from '@/content/copy/invoice'
import type { Invoice } from '@/lib/invoice/model'

// The A4 sheet (docs/05 8.4; plan R6 step 7).
const seller = { name: 'Seller Name', addressLine1: 'Door 1, Street', addressLine2: null, city: 'Chennai', state: 'Tamil Nadu', pin: '600037', phone: '919800000001', email: 'hello@example.com' }
const invoice: Invoice = {
  number: 'PS/26-27/0001',
  date: '14 Nov 2026',
  orderCode: 'PS-1042',
  seller,
  billTo: { name: 'Customer Name', lines: ['Flat 2, Lake View', 'Chennai, Tamil Nadu 600040'] },
  items: [{ title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 2, unitPaise: 180000, linePaise: 360000 }],
  subtotalPaise: 360000,
  shippingPaise: 18000,
  totalPaise: 378000,
  totalInWords: 'Rupees three thousand seven hundred and eighty only',
  payment: { method: 'online', reference: 'pay_ABC123' },
  labels: { from: seller, to: { name: 'Customer Name', lines: ['Flat 2, Lake View', 'Chennai, Tamil Nadu'], pin: '600040', phone: '919876543210' }, orderCode: 'PS-1042' },
}

afterEach(cleanup)

describe('InvoiceSheet', () => {
  it('is a plain INVOICE with "GST not applicable." while GST is off: never a tax invoice', () => {
    const { container } = render(<InvoiceSheet invoice={invoice} words={invoiceCopy} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('INVOICE')
    expect(screen.getByText('GST not applicable.')).toBeTruthy()
    expect(container.textContent).not.toMatch(/tax invoice|gstin|hsn|cgst|sgst|igst/i)
  })

  it('shows the number, date, order, stored amounts with paise and the total in words', () => {
    const { container } = render(<InvoiceSheet invoice={invoice} words={invoiceCopy} />)
    for (const text of ['PS/26-27/0001', '14 Nov 2026', 'Hard copy · Slanting', '₹1,800.00', '₹3,600.00', '₹180.00', '₹3,780.00', 'Rupees three thousand seven hundred and eighty only', 'Paid online (Razorpay)', 'pay_ABC123']) {
      expect(container.textContent).toContain(text)
    }
  })

  it('the staff copy of a hard-copy order has the cut line and both labels, with the PIN and phone big on the TO label', () => {
    render(<InvoiceSheet invoice={invoice} words={invoiceCopy} />)
    expect(screen.getByText('Cut here')).toBeTruthy()
    const to = screen.getByTestId('label-to')
    expect(to.textContent).toContain('600040')
    expect(to.textContent).toContain('+91 98765 43210')
    expect(to.textContent).toContain('Order PS-1042')
    expect(to.textContent).toContain('PREPAID')
    expect(to.getAttribute('data-size')).toBe('normal')
    expect(screen.getByText('From')).toBeTruthy()
  })

  it('without labels (customer copy, PDF-only order) there is no cut line and no label', () => {
    render(<InvoiceSheet invoice={{ ...invoice, labels: null }} words={invoiceCopy} />)
    expect(screen.queryByText('Cut here')).toBeNull()
    expect(screen.queryByTestId('label-to')).toBeNull()
    expect(screen.queryByText('PREPAID')).toBeNull()
  })

  it('never shows "Cash to collect": cash on delivery is off', () => {
    const { container } = render(<InvoiceSheet invoice={invoice} words={invoiceCopy} />)
    expect(container.textContent).not.toContain('Cash to collect')
  })

  it('a UPI payment shows the customer reference and no seller UPI or bank details', () => {
    const { container } = render(<InvoiceSheet invoice={{ ...invoice, payment: { method: 'upi', reference: '412345678901' } }} words={invoiceCopy} />)
    expect(container.textContent).toContain('Paid by UPI')
    expect(container.textContent).not.toMatch(/@ok|@upi|ifsc|account no/i)
  })
})
