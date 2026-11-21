import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CheckoutForm } from '@/components/checkout/checkout-form'
import { getCopy } from '@/content/copy'
import { readBag, writeBag } from '@/lib/bag/browser'
import { INDIAN_STATES } from '@/lib/orders/details'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
const payWithRazorpay = vi.fn()
vi.mock('@/lib/payments/checkout-js', () => ({ payWithRazorpay: (...a: unknown[]) => payWithRazorpay(...a) }))

const copy = getCopy('en')
const words = { ...copy.checkout, formats: copy.product.formats, styles: copy.card.styles }
const w = copy.checkout

const quoteFor = (items: { variantId: string; quantity: number }[]) => {
  const lines = items.map((i) => ({
    variantId: i.variantId,
    productId: 1,
    title: i.variantId === 'pdf' ? 'Kids Workbook' : 'English Handwriting Workbook',
    label: '',
    format: i.variantId === 'pdf' ? 'pdf' : 'hardcopy',
    style: null,
    quantity: i.quantity,
    unitPaise: 180000,
    linePaise: 180000 * i.quantity,
  }))
  const subtotalPaise = lines.reduce((s, l) => s + l.linePaise, 0)
  const shippingPaise = lines.some((l) => l.format === 'hardcopy') ? 18000 : 0
  return { currency: 'INR', lines, subtotalPaise, shippingPaise, totalPaise: subtotalPaise + shippingPaise }
}

let checkoutReply: { status: number; body: unknown } = { status: 201, body: { code: 'PS-1042', token: 'tok_private', payment: null } }
let sent: unknown = null
let verified: unknown = null

beforeEach(() => {
  push.mockReset()
  payWithRazorpay.mockReset()
  sent = null
  verified = null
  checkoutReply = { status: 201, body: { code: 'PS-1042', token: 'tok_private', payment: null } }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      if (url === '/api/bag/quote') return new Response(JSON.stringify(quoteFor(body.items)))
      if (url === '/api/payments/razorpay/verify') {
        verified = body
        return new Response(JSON.stringify({ paid: true }))
      }
      sent = body
      return new Response(JSON.stringify(checkoutReply.body), { status: checkoutReply.status })
    }),
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  writeBag([])
})

const renderForm = (options = { online: true, whatsapp: true }) =>
  render(<CheckoutForm lang="en" words={words} states={INDIAN_STATES} options={options} />)

function fillDetails(withAddress: boolean) {
  fireEvent.change(screen.getByLabelText(w.name), { target: { value: 'Priya Raman' } })
  fireEvent.change(screen.getByLabelText(w.phone), { target: { value: '9876543210' } })
  fireEvent.change(screen.getByLabelText(w.email), { target: { value: 'priya@example.com' } })
  if (withAddress) {
    fireEvent.change(screen.getByLabelText(w.line1), { target: { value: 'No. 12, 3rd Street' } })
    fireEvent.change(screen.getByLabelText(w.city), { target: { value: 'Chennai' } })
    fireEvent.change(screen.getByLabelText(w.state), { target: { value: 'Tamil Nadu' } })
    fireEvent.change(screen.getByLabelText(w.pin), { target: { value: '600037' } })
  }
  fireEvent.click(screen.getByLabelText(new RegExp(w.consent.slice(0, 20))))
}

describe('CheckoutForm (docs/05 8.1 steps 2–4)', () => {
  it('shows the order as the server priced it, and asks for an address when there is a hard copy', async () => {
    writeBag([{ variantId: 'hc', quantity: 2 }])
    renderForm()
    expect(await screen.findByText('₹3,780')).toBeTruthy()
    expect(screen.getByLabelText(w.line1)).toBeTruthy()
    expect(screen.getByLabelText(w.pin).getAttribute('inputmode')).toBe('numeric')
    expect(screen.getByLabelText(w.phone).getAttribute('autocomplete')).toBe('tel')
  })

  it('asks for no address on a PDF-only order', async () => {
    writeBag([{ variantId: 'pdf', quantity: 1 }])
    renderForm()
    await screen.findByText('Kids Workbook')
    expect(screen.queryByLabelText(w.line1)).toBeNull()
  })

  it('offers only the payment paths that are switched on', async () => {
    writeBag([{ variantId: 'pdf', quantity: 1 }])
    renderForm({ online: false, whatsapp: true })
    await screen.findByText('Kids Workbook')
    expect(screen.queryByLabelText(new RegExp(w.payOnline))).toBeNull()
    expect(screen.getByLabelText(new RegExp(w.payWhatsapp))).toBeTruthy()
  })

  it('says ordering is not open yet when no payment path is on', async () => {
    writeBag([{ variantId: 'pdf', quantity: 1 }])
    renderForm({ online: false, whatsapp: false })
    expect(await screen.findByText(w.noPayment)).toBeTruthy()
    expect(screen.queryByRole('button', { name: w.placeOrder })).toBeNull()
  })

  it('places the order with ids, quantities and details only, empties the bag and opens the order page', async () => {
    writeBag([{ variantId: 'hc', quantity: 1 }])
    renderForm()
    await screen.findByText('English Handwriting Workbook')
    fillDetails(true)
    fireEvent.click(screen.getByLabelText(new RegExp(w.payWhatsapp)))
    fireEvent.click(screen.getByRole('button', { name: w.placeOrder }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en/order/tok_private'))
    expect(sent).toEqual({
      items: [{ variantId: 'hc', quantity: 1 }],
      name: 'Priya Raman',
      phone: '9876543210',
      email: 'priya@example.com',
      address: { line1: 'No. 12, 3rd Street', line2: '', city: 'Chennai', state: 'Tamil Nadu', pin: '600037' },
      consent: true,
      paymentChoice: 'whatsapp',
      language: 'en',
    })
    expect(readBag()).toEqual([])
  })

  it('Pay online opens Razorpay for the server’s order, verifies the payment, then opens the order page to confirm', async () => {
    writeBag([{ variantId: 'pdf', quantity: 1 }])
    const payment = { keyId: 'rzp_test_abc', razorpayOrderId: 'order_Abc', amount: 180000, currency: 'INR' }
    checkoutReply = { status: 201, body: { code: 'PS-1042', token: 'tok_private', payment } }
    const response = { razorpay_order_id: 'order_Abc', razorpay_payment_id: 'pay_X1', razorpay_signature: 'f'.repeat(64) }
    payWithRazorpay.mockResolvedValue({ kind: 'paid', response })
    renderForm()
    await screen.findByText('Kids Workbook')
    fillDetails(false)
    fireEvent.click(screen.getByRole('button', { name: w.placeOrder }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en/order/tok_private?confirm=1'))
    expect(payWithRazorpay).toHaveBeenCalledWith({ ...payment, code: 'PS-1042', prefill: { name: 'Priya Raman', email: 'priya@example.com', contact: '9876543210' } })
    expect(verified).toEqual(response)
    expect(readBag()).toEqual([])
  })

  it('closing the Razorpay popup still leads to the order page (it offers "Pay now")', async () => {
    writeBag([{ variantId: 'pdf', quantity: 1 }])
    checkoutReply = { status: 201, body: { code: 'PS-1042', token: 'tok_private', payment: { keyId: 'k', razorpayOrderId: 'order_Abc', amount: 180000, currency: 'INR' } } }
    payWithRazorpay.mockResolvedValue({ kind: 'dismissed' })
    renderForm()
    await screen.findByText('Kids Workbook')
    fillDetails(false)
    fireEvent.click(screen.getByRole('button', { name: w.placeOrder }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en/order/tok_private'))
    expect(verified).toBeNull()
  })

  it('marks the fields the server refused and keeps the bag', async () => {
    writeBag([{ variantId: 'hc', quantity: 1 }])
    checkoutReply = { status: 400, body: { error: 'invalid_request', fields: ['phone', 'address.pin'] } }
    renderForm()
    await screen.findByText('English Handwriting Workbook')
    fillDetails(true)
    fireEvent.click(screen.getByRole('button', { name: w.placeOrder }))
    expect(await screen.findByText(w.errors.fields)).toBeTruthy()
    expect(screen.getByLabelText(w.phone).getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText(w.pin).getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText(w.email).getAttribute('aria-invalid')).toBe('false')
    expect(readBag()).toEqual([{ variantId: 'hc', quantity: 1 }])
    expect(push).not.toHaveBeenCalled()
  })

  it('shows the empty-bag message with no form', async () => {
    renderForm()
    expect(await screen.findByText(w.emptyBag)).toBeTruthy()
    expect(screen.queryByLabelText(w.name)).toBeNull()
  })
})
