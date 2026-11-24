import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { InvoiceActions } from '@/components/admin/invoice-actions'
import { adminCopy } from '@/content/copy/admin'
import { trackingWhatsappLink } from '@/lib/whatsapp'

const w = adminCopy.invoice

// The admin's own form state, as Payload's hooks would give it.
let fields: Record<string, { value: unknown }> = {}
let role: string | null = 'fulfilment'
vi.mock('@payloadcms/ui', () => ({
  useDocumentInfo: () => ({ id: 42 }),
  useAuth: () => ({ user: role ? { id: 1, role } : null }),
  useFormFields: (select: (ctx: [typeof fields]) => unknown) => select([fields]),
}))

const order = (status: string, extra: Record<string, unknown> = {}) => {
  fields = Object.fromEntries(
    Object.entries({ status, code: 'PS-1042', phone: '919876543210', language: 'en', invoiceNumber: 'PS/26-27/0001', 'items.0.format': 'hardcopy', ...extra }).map(([k, v]) => [k, { value: v }]),
  )
}

let reply: { status: number; body: unknown } = { status: 200, body: { whatsappUrl: 'https://wa.me/919876543210?text=hi' } }
beforeEach(() => {
  role = 'fulfilment'
  reply = { status: 200, body: { whatsappUrl: 'https://wa.me/919876543210?text=hi' } }
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(reply.body), { status: reply.status })))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('InvoiceActions (docs/05 8.3; plan R6 step 12)', () => {
  it('a paid hard-copy order: Print invoice and labels opens the staff print page', () => {
    order('paid')
    render(<InvoiceActions />)
    const link = screen.getByRole('link', { name: w.printWithLabels })
    expect(link.getAttribute('href')).toBe('/en/staff/orders/42/print')
    expect(link.getAttribute('target')).toBe('_blank')
  })

  it('a PDF-only order prints the invoice only', () => {
    order('paid', { 'items.0.format': 'pdf' })
    render(<InvoiceActions />)
    expect(screen.getByRole('link', { name: w.print })).toBeTruthy()
  })

  it('Send invoice on WhatsApp first prepares the link, then shows a real link to tap (phones block WhatsApp opened by script)', async () => {
    order('paid')
    render(<InvoiceActions />)
    expect(screen.queryByRole('link', { name: w.openWhatsapp })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: w.sendInvoice }))
    const open = await screen.findByRole('link', { name: w.openWhatsapp })
    expect(open.getAttribute('href')).toBe('https://wa.me/919876543210?text=hi')
    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/orders/42/invoice-link')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
  })

  it('shows the server refusal in plain words', async () => {
    order('paid')
    reply = { status: 409, body: { error: 'no_whatsapp_number' } }
    render(<InvoiceActions />)
    fireEvent.click(screen.getByRole('button', { name: w.sendInvoice }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(adminCopy.errors.no_whatsapp_number))
  })

  it('a shipped order: Send tracking on WhatsApp is a plain link with the courier and tracking number', () => {
    order('shipped', { courier: 'India Post', trackingNumber: 'EM123456789IN' })
    render(<InvoiceActions />)
    const link = screen.getByRole('link', { name: w.sendTracking })
    expect(link.getAttribute('href')).toBe(trackingWhatsappLink('919876543210', { code: 'PS-1042', courier: 'India Post', tracking: 'EM123456789IN' }, 'en'))
  })

  it('no tracking button before the order is shipped', () => {
    order('paid')
    render(<InvoiceActions />)
    expect(screen.queryByRole('link', { name: w.sendTracking })).toBeNull()
  })

  it('an order with no invoice (not paid yet) shows nothing', () => {
    order('pending', { invoiceNumber: null })
    const { container } = render(<InvoiceActions />)
    expect(container.textContent).toBe('')
  })

  it('an editor sees nothing', () => {
    order('paid')
    role = 'editor'
    const { container } = render(<InvoiceActions />)
    expect(container.textContent).toBe('')
  })
})

describe('trackingWhatsappLink', () => {
  it('carries the order code, courier and tracking number only, in the customer language', () => {
    const url = new URL(trackingWhatsappLink('919876543210', { code: 'PS-1042', courier: 'India Post', tracking: 'EM123456789IN' }, 'ta')!)
    expect(url.pathname).toBe('/919876543210')
    const text = url.searchParams.get('text') ?? ''
    for (const part of ['PS-1042', 'India Post', 'EM123456789IN']) expect(text).toContain(part)
    expect(text).toContain('கூரியர்')
  })

  it('no link for a number WhatsApp cannot take', () => {
    expect(trackingWhatsappLink('12345', { code: 'PS-1042', courier: 'x', tracking: 'y' }, 'en')).toBeNull()
  })
})
