import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { OrderActions } from '@/components/admin/order-actions'
import { adminCopy as w } from '@/content/copy/admin'

// The admin's own form state, as Payload's hooks would give it.
let fields: Record<string, { value: unknown }> = {}
let role: string | null = 'owner'
vi.mock('@payloadcms/ui', () => ({
  useDocumentInfo: () => ({ id: 42 }),
  useAuth: () => ({ user: role ? { id: 1, role } : null }),
  useFormFields: (select: (ctx: [typeof fields]) => unknown) => select([fields]),
}))

const order = (status: string, paymentChoice: string, formats: string[]) => {
  fields = { status: { value: status }, paymentChoice: { value: paymentChoice }, totalPaise: { value: 198000 } }
  formats.forEach((f, i) => (fields[`items.${i}.format`] = { value: f }))
}

const reload = vi.fn()
let reply: { status: number; body: unknown } = { status: 200, body: { status: 'paid' } }
beforeEach(() => {
  role = 'owner'
  reply = { status: 200, body: { status: 'paid' } }
  reload.mockReset()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(reply.body), { status: reply.status })))
  vi.stubGlobal('location', { ...window.location, reload })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('OrderActions (docs/05 8.3)', () => {
  it('a pending WhatsApp order: Mark as paid (UPI) sends the reference and the amount in paise', async () => {
    order('pending', 'whatsapp', ['hardcopy'])
    render(<OrderActions />)
    fireEvent.change(screen.getByLabelText(w.upiReference), { target: { value: '432198765012' } })
    fireEvent.change(screen.getByLabelText(w.amountReceived), { target: { value: '1,980' } })
    fireEvent.click(screen.getByRole('button', { name: w.markPaid }))
    await waitFor(() => expect(reload).toHaveBeenCalled())
    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/orders/42/mark-paid-upi')
    expect(init.credentials).toBe('include')
    expect(JSON.parse(String(init.body))).toEqual({ upiReference: '432198765012', amountReceivedPaise: 198000 })
  })

  it('shows the order total beside the amount box, to compare', () => {
    order('pending', 'whatsapp', ['hardcopy'])
    render(<OrderActions />)
    expect(screen.getByText(/₹1,980/)).toBeTruthy()
  })

  it('refuses an amount it cannot read, without sending anything', () => {
    order('pending', 'whatsapp', ['hardcopy'])
    render(<OrderActions />)
    fireEvent.change(screen.getByLabelText(w.upiReference), { target: { value: '432198765012' } })
    fireEvent.change(screen.getByLabelText(w.amountReceived), { target: { value: '19.805' } })
    fireEvent.click(screen.getByRole('button', { name: w.markPaid }))
    expect(screen.getByText(w.badAmount)).toBeTruthy()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the server’s refusal in plain words', async () => {
    order('pending', 'whatsapp', ['hardcopy'])
    reply = { status: 422, body: { error: 'amount_mismatch' } }
    render(<OrderActions />)
    fireEvent.change(screen.getByLabelText(w.upiReference), { target: { value: '432198765012' } })
    fireEvent.change(screen.getByLabelText(w.amountReceived), { target: { value: '1900' } })
    fireEvent.click(screen.getByRole('button', { name: w.markPaid }))
    expect(await screen.findByText(w.errors.amount_mismatch)).toBeTruthy()
    expect(reload).not.toHaveBeenCalled()
  })

  it('a pending online order has no Mark as paid (Razorpay does that)', () => {
    order('pending', 'online', ['hardcopy'])
    render(<OrderActions />)
    expect(screen.queryByRole('button', { name: w.markPaid })).toBeNull()
  })

  it('a paid hard-copy order: Mark shipped with courier and tracking number', async () => {
    order('paid', 'online', ['hardcopy', 'pdf'])
    render(<OrderActions />)
    fireEvent.change(screen.getByLabelText(w.courier), { target: { value: 'India Post' } })
    fireEvent.change(screen.getByLabelText(w.trackingNumber), { target: { value: 'EM123456789IN' } })
    fireEvent.click(screen.getByRole('button', { name: w.markShipped }))
    await waitFor(() => expect(reload).toHaveBeenCalled())
    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/orders/42/mark-shipped')
    expect(JSON.parse(String(init.body))).toEqual({ courier: 'India Post', trackingNumber: 'EM123456789IN' })
  })

  it('a paid PDF-only order has nothing to post', () => {
    order('paid', 'online', ['pdf'])
    render(<OrderActions />)
    expect(screen.queryByRole('button', { name: w.markShipped })).toBeNull()
  })

  it('a shipped order: Mark delivered', () => {
    order('shipped', 'online', ['hardcopy'])
    render(<OrderActions />)
    expect(screen.getByRole('button', { name: w.markDelivered })).toBeTruthy()
  })

  it('only the owner sees Cancel, and only while the order is pending', () => {
    order('pending', 'whatsapp', ['hardcopy'])
    render(<OrderActions />)
    expect(screen.getByRole('button', { name: w.cancel })).toBeTruthy()
    cleanup()
    role = 'fulfilment'
    render(<OrderActions />)
    expect(screen.queryByRole('button', { name: w.cancel })).toBeNull()
    expect(screen.getByRole('button', { name: w.markPaid })).toBeTruthy()
  })

  it('an editor sees no actions', () => {
    order('pending', 'whatsapp', ['hardcopy'])
    role = 'editor'
    const { container } = render(<OrderActions />)
    expect(container.textContent).toBe('')
  })
})
