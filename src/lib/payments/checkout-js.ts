// Razorpay Standard Checkout in the browser (docs/05 8.1 "Pay online"). Razorpay's own script and
// popup collect the card or UPI details; our code never sees them. Loaded only when a buyer chooses
// Pay online and presses Place order, so no other page carries it.

export const CHECKOUT_JS = 'https://checkout.razorpay.com/v1/checkout.js'

export type CheckoutResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
export type PayResult = { kind: 'paid'; response: CheckoutResponse } | { kind: 'dismissed' }
type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void }
const razorpayOn = (w: Window) => (w as Window & { Razorpay?: RazorpayCtor }).Razorpay

let loading: Promise<void> | null = null

export function loadCheckoutJs(): Promise<void> {
  if (razorpayOn(window)) return Promise.resolve()
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = CHECKOUT_JS
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        loading = null // let a later try load it again
        script.remove()
        reject(new Error('Razorpay Checkout did not load'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

type Order = { keyId: string; razorpayOrderId: string; amount: number; currency: string; code: string; prefill?: { name: string; email: string; contact: string } }

export async function payWithRazorpay(order: Order): Promise<PayResult> {
  await loadCheckoutJs()
  const Razorpay = razorpayOn(window)!
  // The popup takes our night token, not Razorpay's own blue (docs/05 never list).
  const color = getComputedStyle(document.documentElement).getPropertyValue('--color-night').trim()
  return new Promise((resolve) => {
    new Razorpay({
      key: order.keyId,
      order_id: order.razorpayOrderId, // the amount is fixed by this server-made order
      amount: order.amount,
      currency: order.currency,
      name: 'Passion Scribbles',
      description: order.code,
      ...(order.prefill ? { prefill: order.prefill } : {}),
      ...(color ? { theme: { color } } : {}),
      handler: (response: CheckoutResponse) => resolve({ kind: 'paid', response }),
      modal: { ondismiss: () => resolve({ kind: 'dismissed' }) },
    }).open()
  })
}
