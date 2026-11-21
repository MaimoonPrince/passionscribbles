import { describe, expect, it } from 'vitest'

import { verifyCheckoutSignature, verifyWebhookSignature } from '@/lib/payments/signature'

// Fixed vectors, worked out independently with openssl:
//   printf '%s' 'order_IluGWxBm9U8zJ8|pay_IluGWxBm9U8zJ9' | openssl dgst -sha256 -hmac 'test_key_secret'
//   printf '%s' '{"event":"payment.captured","payload":{}}' | openssl dgst -sha256 -hmac 'test_webhook_secret'
const KEY_SECRET = 'test_key_secret'
const ORDER = 'order_IluGWxBm9U8zJ8'
const PAYMENT = 'pay_IluGWxBm9U8zJ9'
const CHECKOUT_SIG = '1b7c366b19bc8f59686e3c092e1fc541be2a084e631d3645e93eb32bcaf9f8ea'

const WEBHOOK_SECRET = 'test_webhook_secret'
const BODY = '{"event":"payment.captured","payload":{}}'
const WEBHOOK_SIG = 'a76da82c6ccefc623c7ebe75bb5e0a86e18fd359c5758af0550385f1182a1b2f'

describe('checkout signature: HMAC-SHA256(order_id|payment_id, key secret)', () => {
  it('accepts the known vector', () => {
    expect(verifyCheckoutSignature(ORDER, PAYMENT, CHECKOUT_SIG, KEY_SECRET)).toBe(true)
  })

  it('accepts upper-case hex too', () => {
    expect(verifyCheckoutSignature(ORDER, PAYMENT, CHECKOUT_SIG.toUpperCase(), KEY_SECRET)).toBe(true)
  })

  it.each([
    ['one character changed', CHECKOUT_SIG.slice(0, -1) + '0'],
    ['too short', CHECKOUT_SIG.slice(0, 63)],
    ['too long', CHECKOUT_SIG + 'a'],
    ['not hex', 'z'.repeat(64)],
    ['empty', ''],
  ])('refuses a signature that is %s', (_name, sig) => {
    expect(verifyCheckoutSignature(ORDER, PAYMENT, sig, KEY_SECRET)).toBe(false)
  })

  it('refuses the right signature for another payment, or with another secret', () => {
    expect(verifyCheckoutSignature(ORDER, 'pay_Other', CHECKOUT_SIG, KEY_SECRET)).toBe(false)
    expect(verifyCheckoutSignature('order_Other', PAYMENT, CHECKOUT_SIG, KEY_SECRET)).toBe(false)
    expect(verifyCheckoutSignature(ORDER, PAYMENT, CHECKOUT_SIG, 'other_secret')).toBe(false)
  })

  it('refuses everything when the secret is missing', () => {
    expect(verifyCheckoutSignature(ORDER, PAYMENT, CHECKOUT_SIG, '')).toBe(false)
  })
})

describe('webhook signature: HMAC-SHA256(raw body, webhook secret)', () => {
  it('accepts the known vector', () => {
    expect(verifyWebhookSignature(BODY, WEBHOOK_SIG, WEBHOOK_SECRET)).toBe(true)
  })

  it('refuses the same JSON re-serialised with different spacing (only the raw body counts)', () => {
    const respaced = JSON.stringify(JSON.parse(BODY), null, 1)
    expect(verifyWebhookSignature(respaced, WEBHOOK_SIG, WEBHOOK_SECRET)).toBe(false)
  })

  it.each([
    ['missing', null],
    ['empty', ''],
    ['changed', WEBHOOK_SIG.replace(/^a/, 'b')],
    ['not hex', 'g'.repeat(64)],
  ])('refuses a signature header that is %s', (_name, sig) => {
    expect(verifyWebhookSignature(BODY, sig, WEBHOOK_SECRET)).toBe(false)
  })

  it('refuses everything when the webhook secret is missing', () => {
    expect(verifyWebhookSignature(BODY, WEBHOOK_SIG, '')).toBe(false)
  })
})
