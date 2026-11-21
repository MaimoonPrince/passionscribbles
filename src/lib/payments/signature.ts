import { createHmac, timingSafeEqual } from 'node:crypto'

// Razorpay signatures (docs/01 security plan 1; plan R5 step 12). Both are HMAC-SHA256 in hex,
// compared in constant time so the comparison itself leaks nothing.
// https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps/#verify-payment-signature
// https://razorpay.com/docs/webhooks/validate-test/

const HEX64 = /^[0-9a-f]{64}$/i

function matches(data: string, signature: string | null | undefined, secret: string): boolean {
  if (!secret || !signature || !HEX64.test(signature)) return false
  const expected = createHmac('sha256', secret).update(data).digest()
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}

// Sent by Razorpay Checkout to the browser after a payment, signed with the key secret.
export const verifyCheckoutSignature = (orderId: string, paymentId: string, signature: string, keySecret: string): boolean =>
  matches(`${orderId}|${paymentId}`, signature, keySecret)

// The X-Razorpay-Signature header on a webhook, over the raw body exactly as received.
export const verifyWebhookSignature = (rawBody: string, signature: string | null, webhookSecret: string): boolean =>
  matches(rawBody, signature, webhookSecret)
