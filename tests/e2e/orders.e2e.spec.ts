import { createHmac } from 'node:crypto'

import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

import { e2eProduct, e2eStaff } from './fixtures'

// Both payment paths end to end (docs/05 R5 "Done when"). CI only: the throwaway database has the
// WhatsApp number and staff login from fixtures.ts, and PAYMENTS_FAKE=1 stands in for Razorpay's API.
// Razorpay's popup itself is not loaded here; the human checks it in test mode on the preview.
test.skip(!process.env.CI, 'needs the CI database set up by fixtures.ts')

const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET ?? ''
const TOTAL = e2eProduct.pricePaise + 18000 // one hard copy plus ₹180 India shipping
const buyer = { name: 'Test Buyer', phone: '9876543210', email: 'buyer@example.com', line1: 'No. 12, Test Street', city: 'Chennai', pin: '600037' }

async function checkout(page: Page, payment: RegExp) {
  await page.goto(`/en/workbooks/${e2eProduct.slug}`)
  await page.locator('#buy-box').getByRole('button', { name: 'Add to bag' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Checkout' }).click()
  await expect(page).toHaveURL('/en/checkout', { timeout: 20_000 })

  await page.getByLabel('Full name').fill(buyer.name)
  await page.getByLabel('WhatsApp number').fill(buyer.phone)
  await page.getByLabel('Email').fill(buyer.email)
  await page.getByLabel('House or flat, and street').fill(buyer.line1)
  await page.getByLabel('City or town').fill(buyer.city)
  await page.getByLabel('State').selectOption('Tamil Nadu')
  await page.getByLabel('PIN code').fill(buyer.pin)
  await page.getByLabel(payment).check()
  await page.getByLabel(/I agree to the terms/).check()
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page).toHaveURL(/\/en\/order\/[A-Za-z0-9_-]{20,}/, { timeout: 20_000 })
  const heading = await page.getByRole('heading', { level: 1 }).textContent()
  return heading!.replace('Order ', '').trim() // PS-1001
}

async function staffOrder(request: APIRequestContext, code: string) {
  const login = await request.post('/api/users/login', { data: e2eStaff })
  expect(login.ok()).toBe(true)
  const res = await request.get(`/api/orders?where[code][equals]=${code}&depth=0`)
  return (await res.json()).docs[0]
}

const signed = (body: string) => createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex')

test('Pay on WhatsApp: the order is saved, WhatsApp carries no personal details, staff mark it paid', async ({ page, playwright, baseURL }) => {
  const code = await checkout(page, /Pay on WhatsApp/)
  await expect(page.getByText('Order saved, payment pending')).toBeVisible()

  const href = await page.getByRole('link', { name: 'Continue on WhatsApp to pay' }).getAttribute('href')
  expect(href).toMatch(/^https:\/\/wa\.me\/919800000000\?text=/)
  const message = decodeURIComponent(href!.split('?text=')[1])
  expect(message).toContain(code)
  expect(message).toContain(e2eProduct.title)
  expect(message).toContain('Total: ₹1,414')
  for (const secret of [buyer.name, buyer.phone, buyer.email, buyer.line1, buyer.city, buyer.pin]) expect(message).not.toContain(secret)

  // Someone who is not logged in is refused.
  const anon = await playwright.request.newContext({ baseURL })
  const staff = await playwright.request.newContext({ baseURL })
  const order = await staffOrder(staff, code)
  expect((await anon.post(`/api/orders/${order.id}/mark-paid-upi`, { data: { upiReference: 'E2E123456', amountReceivedPaise: TOTAL } })).status()).toBe(403)

  // The wrong amount is refused; the right one marks it paid.
  expect((await staff.post(`/api/orders/${order.id}/mark-paid-upi`, { data: { upiReference: 'E2E123456', amountReceivedPaise: TOTAL - 100 } })).status()).toBe(422)
  expect((await staff.post(`/api/orders/${order.id}/mark-paid-upi`, { data: { upiReference: 'E2E123456', amountReceivedPaise: TOTAL } })).status()).toBe(200)
  await page.reload()
  await expect(page.getByText('Paid', { exact: true })).toBeVisible()
})

test('Pay online: the signed webhook marks it paid once, and a replay changes nothing', async ({ page, request, playwright, baseURL }) => {
  // Razorpay's popup is not loaded in CI: a stand-in closes at once, so the order page offers Pay now.
  await page.route('https://checkout.razorpay.com/v1/checkout.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.Razorpay = class { constructor(o) { this.o = o } open() { this.o.modal.ondismiss() } }' }),
  )
  const code = await checkout(page, /Pay online now/)
  await expect(page.getByText('Waiting for your payment')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pay now' })).toBeVisible()

  const body = JSON.stringify({
    entity: 'event',
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_E2E1', order_id: `order_fake${code.replace('-', '')}`, amount: TOTAL, currency: 'INR', status: 'captured' } } },
  })
  const headers = { 'content-type': 'application/json', 'x-razorpay-signature': signed(body), 'x-razorpay-event-id': `evt_e2e_${code}` }

  // A forged signature is refused.
  expect((await request.post('/api/webhooks/razorpay', { data: body, headers: { ...headers, 'x-razorpay-signature': signed(body + ' ') } })).status()).toBe(401)

  const first = await request.post('/api/webhooks/razorpay', { data: body, headers })
  expect(await first.json()).toEqual({ result: 'processed' })
  const replay = await request.post('/api/webhooks/razorpay', { data: body, headers })
  expect(await replay.json()).toEqual({ result: 'duplicate' })

  await page.reload()
  await expect(page.getByText('Paid', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Send my order on WhatsApp' })).toBeVisible()

  const order = await staffOrder(await playwright.request.newContext({ baseURL }), code)
  expect(order.statusHistory.filter((h: { to: string }) => h.to === 'paid')).toHaveLength(1)
})

test('a tampered amount changes nothing: the server prices the order', async ({ request }) => {
  const product = await (await request.get(`/api/products?where[slug][equals]=${e2eProduct.slug}&depth=0`)).json()
  const variantId = product.docs[0].variants[0].id
  const res = await request.post('/api/checkout', {
    data: {
      items: [{ variantId, quantity: 1, pricePaise: 1 }],
      totalPaise: 1,
      ...buyer,
      address: { line1: buyer.line1, city: buyer.city, state: 'Tamil Nadu', pin: buyer.pin },
      consent: true,
      paymentChoice: 'online',
      language: 'en',
    },
  })
  expect(res.status()).toBe(201)
  expect((await res.json()).payment.amount).toBe(TOTAL)
})
