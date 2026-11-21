import { afterEach, describe, expect, it, vi } from 'vitest'

import { CHECKOUT_JS, loadCheckoutJs, payWithRazorpay } from '@/lib/payments/checkout-js'

type Opts = { handler: (r: unknown) => void; modal: { ondismiss: () => void } } & Record<string, unknown>
let lastOptions: Opts | null = null
const open = vi.fn()

// Razorpay's own script defines window.Razorpay; here a stand-in records what we pass it.
function installRazorpay() {
  ;(window as unknown as { Razorpay: unknown }).Razorpay = class {
    constructor(options: Opts) {
      lastOptions = options
    }
    open = open
  }
}

afterEach(() => {
  document.head.querySelectorAll('script').forEach((s) => s.remove())
  delete (window as unknown as { Razorpay?: unknown }).Razorpay
  lastOptions = null
  open.mockReset()
})

const order = { keyId: 'rzp_test_abc', razorpayOrderId: 'order_Abc', amount: 198000, currency: 'INR', code: 'PS-1042', prefill: { name: 'Priya', email: 'p@example.com', contact: '9876543210' } }

describe('Razorpay Checkout in the browser', () => {
  it('loads Razorpay’s own script once, from checkout.razorpay.com', async () => {
    const first = loadCheckoutJs()
    const second = loadCheckoutJs()
    const scripts = document.head.querySelectorAll(`script[src="${CHECKOUT_JS}"]`)
    expect(scripts).toHaveLength(1)
    expect(CHECKOUT_JS).toBe('https://checkout.razorpay.com/v1/checkout.js')
    installRazorpay()
    scripts[0].dispatchEvent(new Event('load'))
    await Promise.all([first, second])
  })

  it('opens Razorpay for the server’s order and amount, coloured with the slate token', async () => {
    installRazorpay()
    document.documentElement.style.setProperty('--color-slate', '#686E87')
    const result = payWithRazorpay(order)
    await vi.waitFor(() => expect(open).toHaveBeenCalled())
    expect(lastOptions).toMatchObject({
      key: 'rzp_test_abc',
      order_id: 'order_Abc',
      amount: 198000,
      currency: 'INR',
      name: 'Passion Scribbles',
      description: 'PS-1042',
      prefill: order.prefill,
      theme: { color: '#686E87' },
    })
    lastOptions!.handler({ razorpay_order_id: 'order_Abc', razorpay_payment_id: 'pay_X1', razorpay_signature: 'f'.repeat(64) })
    expect(await result).toEqual({ kind: 'paid', response: { razorpay_order_id: 'order_Abc', razorpay_payment_id: 'pay_X1', razorpay_signature: 'f'.repeat(64) } })
  })

  it('reports a closed popup as dismissed', async () => {
    installRazorpay()
    const result = payWithRazorpay(order)
    await vi.waitFor(() => expect(open).toHaveBeenCalled())
    lastOptions!.modal.ondismiss()
    expect(await result).toEqual({ kind: 'dismissed' })
  })
})
