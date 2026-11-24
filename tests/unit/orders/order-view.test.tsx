import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { OrderView } from '@/components/order/order-view'
import { getCopy } from '@/content/copy'
import type { PublicOrder } from '@/lib/orders/status'

const copy = getCopy('en')
const words = { ...copy.order, summary: { ...copy.checkout, formats: copy.product.formats, styles: copy.card.styles } }
const w = copy.order

const order: PublicOrder = {
  code: 'PS-1042',
  status: 'pending',
  paymentChoice: 'whatsapp',
  currency: 'INR',
  items: [{ title: 'English Handwriting Workbook', format: 'hardcopy', style: 'slanting', quantity: 1, linePaise: 180000 }],
  subtotalPaise: 180000,
  shippingPaise: 18000,
  totalPaise: 198000,
  hasInvoice: false,
  payment: null,
}
const links = { upi: 'https://wa.me/919800000000?text=upi', paid: 'https://wa.me/919800000000?text=paid' }

afterEach(cleanup)

describe('OrderView (docs/05 8.1, 8.2)', () => {
  it('Pay on WhatsApp, pending: "Order saved, payment pending" and a plain link to continue on WhatsApp', () => {
    render(<OrderView order={order} words={words} whatsapp={links} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Order PS-1042')
    expect(screen.getByText(w.status.pendingWhatsapp)).toBeTruthy()
    const link = screen.getByRole('link', { name: w.continueWhatsapp })
    expect(link.tagName).toBe('A') // a real tap on a real link: phones block WhatsApp opened from script
    expect(link.getAttribute('href')).toBe(links.upi)
    expect(screen.getByText('₹1,980')).toBeTruthy()
  })

  it('paid online: "Paid" and the button to send the order on WhatsApp', () => {
    render(<OrderView order={{ ...order, status: 'paid', paymentChoice: 'online' }} words={words} whatsapp={links} />)
    expect(screen.getByText(w.status.paid)).toBeTruthy()
    expect(screen.getByRole('link', { name: w.sendWhatsapp }).getAttribute('href')).toBe(links.paid)
  })

  it('pending online: waiting for payment, and no WhatsApp button yet', () => {
    render(<OrderView order={{ ...order, paymentChoice: 'online' }} words={words} whatsapp={links} />)
    expect(screen.getByText(w.status.pendingOnline)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  })

  it('shows no WhatsApp button when no business number is set', () => {
    render(<OrderView order={order} words={words} whatsapp={{ upi: null, paid: null }} />)
    expect(screen.queryByRole('link', { name: w.continueWhatsapp })).toBeNull()
  })

  it.each(['shipped', 'delivered', 'cancelled', 'refunded'] as const)('%s: the status and its note, no WhatsApp button', (status) => {
    render(<OrderView order={{ ...order, status }} words={words} whatsapp={links} />)
    expect(screen.getByText(w.status[status])).toBeTruthy()
    expect(screen.getByText(w.note[status])).toBeTruthy()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
  })

  it('says where the PDF download will appear when the order has a PDF', () => {
    render(<OrderView order={{ ...order, items: [{ title: 'Kids Workbook', format: 'pdf', style: null, quantity: 1, linePaise: 129900 }] }} words={words} whatsapp={links} />)
    expect(screen.getByText(w.pdfNote)).toBeTruthy()
  })

  it('reminds the buyer the link is private', () => {
    render(<OrderView order={order} words={words} whatsapp={links} />)
    expect(screen.getByText(w.privateLink)).toBeTruthy()
  })
})

describe('OrderView: the invoice link', () => {
  it('shows "View invoice" only once the order has an invoice', () => {
    const href = '/en/order/tok/invoice'
    const { rerender } = render(<OrderView order={order} words={words} whatsapp={links} invoiceHref={href} />)
    expect(screen.queryByRole('link', { name: w.viewInvoice })).toBeNull()
    rerender(<OrderView order={{ ...order, status: 'paid', hasInvoice: true }} words={words} whatsapp={links} invoiceHref={href} />)
    expect(screen.getByRole('link', { name: w.viewInvoice }).getAttribute('href')).toBe(href)
  })
})
