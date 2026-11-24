import { describe, expect, it, vi } from 'vitest'

import { runInvoiceLink, type InvoiceLinkDeps, type LinkOrder } from '@/lib/invoice/send'

// "Send invoice on WhatsApp" (docs/05 8.3; plan R6 step 11): POST /api/orders/:id/invoice-link makes a
// fresh private invoice link and answers with a wa.me link to the customer, for the founder to press send.
const order: LinkOrder = { id: 7, code: 'PS-1042', phone: '919876543210', language: 'en', invoiceNumber: 'PS/26-27/0001' }
const staff = (role: 'owner' | 'editor' | 'fulfilment') => ({ id: 1, role })

function deps(over: Partial<InvoiceLinkDeps> = {}): InvoiceLinkDeps {
  return {
    user: staff('fulfilment'),
    sameOrigin: true,
    findOrder: vi.fn(async (id: string) => (id === '7' ? order : null)),
    rotate: vi.fn(async () => 'inv_fresh_token'),
    siteUrl: 'https://passionscribbles.com',
    ...over,
  }
}

describe('runInvoiceLink', () => {
  it('Owner and Fulfilment get a wa.me link to the customer carrying a fresh invoice link', async () => {
    for (const role of ['owner', 'fulfilment'] as const) {
      const d = deps({ user: staff(role) })
      const res = await runInvoiceLink('7', d)
      expect(res.status).toBe(200)
      const url = new URL(res.body.whatsappUrl!)
      expect(url.origin + url.pathname).toBe('https://wa.me/919876543210')
      const text = url.searchParams.get('text') ?? ''
      expect(text).toContain('PS-1042')
      expect(text).toContain('https://passionscribbles.com/en/order/inv_fresh_token/invoice')
      expect(d.rotate).toHaveBeenCalledWith(7)
    }
  })

  it('the message carries the order code and the link only: no name, address or email', async () => {
    const res = await runInvoiceLink('7', deps())
    const text = new URL(res.body.whatsappUrl!).searchParams.get('text') ?? ''
    expect(text).not.toMatch(/@|Chennai|600040|Priya/)
  })

  it('is written in the customer language', async () => {
    const res = await runInvoiceLink('7', deps({ findOrder: vi.fn(async () => ({ ...order, language: 'ta' as const })) }))
    expect(new URL(res.body.whatsappUrl!).searchParams.get('text')).toContain('/ta/order/inv_fresh_token/invoice')
  })

  it('an editor, a visitor, or a request from another site is refused, and no link is made', async () => {
    for (const d of [deps({ user: staff('editor') }), deps({ user: null }), deps({ sameOrigin: false })]) {
      expect(await runInvoiceLink('7', d)).toEqual({ status: 403, body: { error: 'forbidden' } })
      expect(d.rotate).not.toHaveBeenCalled()
    }
  })

  it.each(['8', 'abc', '1;DROP'])('an unknown or malformed order (%s) is not found', async (id) => {
    expect(await runInvoiceLink(id, deps())).toEqual({ status: 404, body: { error: 'not_found' } })
  })

  it('an order with no invoice yet is refused, and no link is made', async () => {
    const d = deps({ findOrder: vi.fn(async () => ({ ...order, invoiceNumber: null })) })
    expect(await runInvoiceLink('7', d)).toEqual({ status: 409, body: { error: 'no_invoice' } })
    expect(d.rotate).not.toHaveBeenCalled()
  })

  it('a number WhatsApp cannot take is refused before a link is made', async () => {
    const d = deps({ findOrder: vi.fn(async () => ({ ...order, phone: '4412345' })) })
    expect(await runInvoiceLink('7', d)).toEqual({ status: 409, body: { error: 'no_whatsapp_number' } })
    expect(d.rotate).not.toHaveBeenCalled()
  })
})
