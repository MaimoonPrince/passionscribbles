import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { OrderLive } from '@/components/order/order-live'
import { getCopy } from '@/content/copy'
import type { PublicOrder } from '@/lib/orders/status'

const payWithRazorpay = vi.fn()
vi.mock('@/lib/payments/checkout-js', () => ({ payWithRazorpay: (...a: unknown[]) => payWithRazorpay(...a) }))

const copy = getCopy('en')
const words = { ...copy.order, summary: { ...copy.checkout, formats: copy.product.formats, styles: copy.card.styles } }
const w = copy.order
const TOKEN = 'k3J9xq2N8vR4mT6pW1yZ5aB7cD0eF2gH4iJ6kL8mN0o'
const payment = { keyId: 'rzp_test_abc', razorpayOrderId: 'order_Abc', amount: 198000, currency: 'INR' }
const pendingOnline: PublicOrder = {
  code: 'PS-1042',
  status: 'pending',
  paymentChoice: 'online',
  currency: 'INR',
  items: [{ title: 'English Handwriting Workbook', format: 'hardcopy', style: null, quantity: 1, linePaise: 180000 }],
  subtotalPaise: 180000,
  shippingPaise: 18000,
  totalPaise: 198000,
  hasInvoice: false,
  payment,
}
const links = { upi: 'https://wa.me/919800000000?text=upi', paid: 'https://wa.me/919800000000?text=paid' }

// The server: answers the status route from `serverOrder`, records verify calls.
let serverOrder: PublicOrder
let verified: unknown[]
let statusBodies: unknown[]
beforeEach(() => {
  serverOrder = pendingOnline
  verified = []
  statusBodies = []
  payWithRazorpay.mockReset()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      if (url === '/api/payments/razorpay/verify') {
        verified.push(body)
        serverOrder = { ...serverOrder, status: 'paid', payment: null }
        return new Response(JSON.stringify({ paid: true }))
      }
      statusBodies.push(body)
      return new Response(JSON.stringify(serverOrder))
    }),
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const renderLive = (initial: PublicOrder = pendingOnline, onlineAvailable = true, confirm = false) =>
  render(<OrderLive token={TOKEN} initial={initial} onlineAvailable={onlineAvailable} confirm={confirm} words={words} whatsapp={links} pollMs={5} maxPolls={3} />)

describe('OrderLive: confirming and Pay now', () => {
  it('just back from Razorpay: says "Confirming", checks the status, and shows Paid once the server has it', async () => {
    serverOrder = { ...pendingOnline, status: 'paid', payment: null }
    renderLive(pendingOnline, true, true)
    expect(screen.getByText(w.confirming)).toBeTruthy()
    expect(await screen.findByText(w.status.paid)).toBeTruthy()
    expect(statusBodies[0]).toEqual({ token: TOKEN })
    expect(screen.getByRole('link', { name: w.sendWhatsapp })).toBeTruthy()
  })

  it('stops checking after a while and says it is still confirming, with Pay now still there', async () => {
    renderLive(pendingOnline, true, true)
    expect(await screen.findByText(w.slow)).toBeTruthy()
    expect(statusBodies).toHaveLength(3)
    expect(screen.getByRole('button', { name: w.payNow })).toBeTruthy()
  })

  it('Pay now: asks the server for the payment, opens Razorpay, verifies, and shows Paid', async () => {
    payWithRazorpay.mockResolvedValue({ kind: 'paid', response: { razorpay_order_id: 'order_Abc', razorpay_payment_id: 'pay_X1', razorpay_signature: 'f'.repeat(64) } })
    renderLive()
    fireEvent.click(screen.getByRole('button', { name: w.payNow }))
    expect(await screen.findByText(w.status.paid)).toBeTruthy()
    expect(statusBodies[0]).toEqual({ token: TOKEN, pay: true })
    expect(payWithRazorpay).toHaveBeenCalledWith({ ...payment, code: 'PS-1042' })
    expect(verified).toEqual([{ razorpay_order_id: 'order_Abc', razorpay_payment_id: 'pay_X1', razorpay_signature: 'f'.repeat(64) }])
  })

  it('closing the popup leaves the order pending, with Pay now still there', async () => {
    payWithRazorpay.mockResolvedValue({ kind: 'dismissed' })
    renderLive()
    fireEvent.click(screen.getByRole('button', { name: w.payNow }))
    await waitFor(() => expect(payWithRazorpay).toHaveBeenCalled())
    expect(verified).toEqual([])
    expect(await screen.findByRole('button', { name: w.payNow })).toBeTruthy()
    expect(screen.getByText(w.status.pendingOnline)).toBeTruthy()
  })

  it('says so if the payment cannot be started', async () => {
    serverOrder = { ...pendingOnline, payment: null }
    renderLive()
    fireEvent.click(screen.getByRole('button', { name: w.payNow }))
    expect(await screen.findByText(w.payFailed)).toBeTruthy()
    expect(payWithRazorpay).not.toHaveBeenCalled()
  })

  it('a Pay on WhatsApp order: no Pay now and no checking, even with ?confirm=1', () => {
    renderLive({ ...pendingOnline, paymentChoice: 'whatsapp', payment: null }, true, true)
    expect(screen.queryByRole('button', { name: w.payNow })).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('no Pay now while online payment is not set up', () => {
    renderLive(pendingOnline, false)
    expect(screen.queryByRole('button', { name: w.payNow })).toBeNull()
  })
})
