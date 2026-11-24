import { describe, expect, it } from 'vitest'

import { getCopy } from '@/content/copy'
import { customerInvoice, customerOrderSaved, customerShipped, founderNewOrder, founderPaid, type EmailOrder } from '@/lib/orders/emails'

const order: EmailOrder = {
  id: 42,
  code: 'PS-1042',
  paymentChoice: 'whatsapp',
  language: 'en',
  items: [
    { title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 2 },
    { title: 'Kids Workbook', format: 'pdf', style: null, quantity: 1 },
  ],
  totalPaise: 507900,
  email: 'priya@example.com',
  courier: 'India Post',
  trackingNumber: 'EM123456789IN',
  invoiceNumber: 'PS/26-27/0007',
}
// What else an order holds, which the founder's emails never need (she looks it up in admin).
const personal = { name: 'Priya Raman', phone: '919876543210', address: { line1: 'No. 12, 3rd Street', city: 'Chennai', pin: '600037' } }
const SITE = 'https://passionscribbles.com'

describe('emails to the founder', () => {
  it('new order: code, total, payment choice, items and the admin link, and no customer details', () => {
    const e = founderNewOrder({ ...order, ...personal }, 'founder@example.com', SITE)
    expect(e.to).toBe('founder@example.com')
    expect(e.subject).toBe('New order PS-1042 · ₹5,079 · Pay on WhatsApp')
    expect(e.text).toContain('• English Handwriting Workbook (Hard copy, Slanting) × 2')
    expect(e.text).toContain(`${SITE}/admin/collections/orders/42`)
    for (const secret of ['Priya', '9876543210', 'priya@example.com', 'No. 12', 'Chennai', '600037']) expect(e.subject + e.text).not.toContain(secret)
  })

  it('paid online', () => {
    const e = founderPaid({ ...order, paymentChoice: 'online' }, 'founder@example.com', SITE)
    expect(e.subject).toBe('Paid: PS-1042 · ₹5,079 · Razorpay')
    expect(e.text).toContain(`${SITE}/admin/collections/orders/42`)
  })
})

describe('emails to the customer, in their language', () => {
  const link = `${SITE}/en/order/tok_private`

  it.each(['en', 'ta', 'hi'] as const)('order saved (%s): the code, the items, the total and the private order link', (lang) => {
    const e = customerOrderSaved({ ...order, language: lang }, link)
    const words = getCopy(lang).email
    expect(e.to).toBe('priya@example.com')
    expect(e.subject).toBe(words.savedSubject.replace('{code}', 'PS-1042'))
    expect(e.text).toContain('PS-1042')
    expect(e.text).toContain('₹5,079')
    expect(e.text).toContain(link)
    expect(e.text).toContain(words.whatsappNext)
  })

  it('order saved, Pay online: says to pay from the order page', () => {
    const e = customerOrderSaved({ ...order, paymentChoice: 'online' }, `${SITE}/en/order/t`)
    expect(e.text).toContain(getCopy('en').email.onlineNext)
  })

  it.each(['en', 'ta', 'hi'] as const)('shipped (%s): courier and tracking number', (lang) => {
    const e = customerShipped({ ...order, language: lang })
    expect(e.subject).toBe(getCopy(lang).email.shippedSubject.replace('{code}', 'PS-1042'))
    expect(e.text).toContain('India Post')
    expect(e.text).toContain('EM123456789IN')
  })
})

describe('the invoice email (plan R6 step 9)', () => {
  const link = `${SITE}/en/order/inv_private/invoice`

  it('goes to the customer with the invoice number and the private invoice link, and nothing else personal', () => {
    const e = customerInvoice(order, link)
    expect(e.to).toBe('priya@example.com')
    expect(e.subject).toBe('Your invoice for order PS-1042')
    expect(e.text).toContain('PS/26-27/0007')
    expect(e.text).toContain(link)
    for (const secret of ['Priya', '9876543210', 'No. 12', '600037']) expect(e.subject + e.text).not.toContain(secret)
  })

  it.each(['ta', 'hi'] as const)('is written in the customer language (%s)', (language) => {
    const e = customerInvoice({ ...order, language }, link)
    expect(e.subject).toBe(getCopy(language).email.invoiceSubject.replace('{code}', 'PS-1042'))
  })
})
