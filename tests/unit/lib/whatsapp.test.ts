import { describe, expect, it } from 'vitest'

import { getCopy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'
import { messageFromOrder, orderMessage, whatsappLink } from '@/lib/whatsapp'

const wordsFor = (lang: Locale) => {
  const c = getCopy(lang)
  return { ...c.whatsapp, formats: c.product.formats, styles: c.card.styles }
}

const items = [
  { title: 'English Handwriting Workbook', format: 'hardcopy' as const, style: 'slanting' as const, quantity: 1 },
  { title: 'Tamil Handwriting Workbook', format: 'pdf' as const, style: null, quantity: 1 },
]

// A whole order as the database holds it: the builder must pick only what the message may carry.
const fullOrder = {
  id: 42,
  code: 'PS-1042',
  status: 'pending',
  paymentChoice: 'whatsapp' as const,
  items: items.map((i) => ({ ...i, unitPaise: 150000, linePaise: 150000, productId: '1', variantId: 'v1', label: 'internal label' })),
  subtotalPaise: 291900,
  shippingPaise: 18000,
  totalPaise: 309900,
  name: 'Priya Raman',
  phone: '919876543210',
  email: 'priya@example.com',
  address: { line1: 'No. 12, 3rd Street', line2: 'Mogappair West', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
  accessTokenHash: 'abc123hash',
}

describe('orderMessage (docs/05 8.2)', () => {
  it('writes the English message: code, items, total and payment choice', () => {
    expect(orderMessage({ code: 'PS-1042', items, totalPaise: 309900, payment: 'upi' }, wordsFor('en'))).toBe(
      [
        "Hi Passion Scribbles! I've placed order PS-1042.",
        '• English Handwriting Workbook (Hard copy, Slanting) × 1',
        '• Tamil Handwriting Workbook (PDF) × 1',
        'Total: ₹3,099',
        "Payment: I'd like to pay by UPI here.",
      ].join('\n'),
    )
  })

  it('says "Paid online" for an order paid through Razorpay', () => {
    expect(orderMessage({ code: 'PS-1042', items, totalPaise: 309900, payment: 'paid-online' }, wordsFor('en'))).toContain('Payment: Paid online (Razorpay)')
  })

  it.each(['ta', 'hi'] as const)('is written in %s, with the brand name and code unchanged', (lang) => {
    const msg = orderMessage({ code: 'PS-1042', items, totalPaise: 309900, payment: 'upi' }, wordsFor(lang))
    expect(msg).toContain('Passion Scribbles')
    expect(msg).toContain('PS-1042')
    expect(msg).toContain('₹3,099')
    expect(msg).not.toContain("I've placed order")
  })
})

describe('whatsappLink', () => {
  it.each(['en', 'ta', 'hi'] as const)('encodes the %s message fully into a wa.me link, and decodes back exactly', (lang) => {
    const msg = orderMessage({ code: 'PS-1042', items, totalPaise: 309900, payment: 'upi' }, wordsFor(lang))
    const link = whatsappLink('919800000000', msg)!
    expect(link.startsWith('https://wa.me/919800000000?text=')).toBe(true)
    expect(link).toMatch(/^[\x21-\x7e]+$/) // nothing left unencoded: no spaces, newlines or non-ASCII
    expect(link).toContain('%0A') // line breaks
    expect(link).toContain('%E2%82%B9') // ₹
    expect(decodeURIComponent(new URL(link).search.slice('?text='.length))).toBe(msg)
  })

  it('carries no name, phone, email or address, even when built from a whole order', () => {
    const link = whatsappLink('919800000000', messageFromOrder(fullOrder, true, wordsFor('en')))!
    const decoded = decodeURIComponent(link)
    for (const secret of ['Priya', '9876543210', 'priya@example.com', 'No. 12', 'Mogappair', 'Chennai', '600037', 'abc123hash', 'internal label']) {
      expect(decoded).not.toContain(secret)
    }
    expect(decoded).toContain('PS-1042')
  })

  it('picks the payment line from the order: UPI for Pay on WhatsApp, "Paid online" for a paid online order', () => {
    expect(messageFromOrder(fullOrder, false, wordsFor('en'))).toContain("I'd like to pay by UPI here")
    expect(messageFromOrder({ ...fullOrder, paymentChoice: 'online' }, true, wordsFor('en'))).toContain('Paid online (Razorpay)')
  })

  it.each([null, '', '98765', '+919800000000', '91 98000 00000', '9'.repeat(16)])('gives no link without a proper business number (%o)', (number) => {
    expect(whatsappLink(number, 'hi')).toBeNull()
  })
})
