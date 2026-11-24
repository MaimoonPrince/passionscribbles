import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

import { e2ePdfProduct, e2eProduct, e2eStaff } from './fixtures'

// The invoice and parcel labels end to end (docs/05 R6 "Done when"; plan R6 step 13). CI only: the
// throwaway database has the WhatsApp number and the Fulfilment login from fixtures.ts.
test.skip(!process.env.CI, 'needs the CI database set up by fixtures.ts')

// A long but real-shaped address: name + two street lines + city and state + PIN.
const buyer = {
  name: 'Venkata Subramanian Iyer',
  phone: '9876543210',
  email: 'invoice-buyer@example.com',
  address: { line1: 'Flat 12B, Second Floor, Lakshmi Apartments', line2: 'Thoraipakkam Junction, Old Mahabalipuram Road', city: 'Chennai', state: 'Tamil Nadu', pin: '600097' },
}

async function variantId(request: APIRequestContext, slug: string): Promise<string> {
  const product = await (await request.get(`/api/products?where[slug][equals]=${slug}&depth=0`)).json()
  return product.docs[0].variants[0].id
}

// Places a Pay-on-WhatsApp order through the real checkout API and has the Fulfilment user mark it
// paid, as the founder does after a UPI payment. Returns the order and its private order-link token.
async function paidOrder(api: APIRequestContext, slug: string, withAddress: boolean) {
  const res = await api.post('/api/checkout', {
    data: {
      items: [{ variantId: await variantId(api, slug), quantity: 1 }],
      name: buyer.name,
      phone: buyer.phone,
      email: buyer.email,
      ...(withAddress ? { address: buyer.address } : {}),
      consent: true,
      paymentChoice: 'whatsapp',
      language: 'en',
    },
  })
  expect(res.status()).toBe(201)
  const { code, token } = (await res.json()) as { code: string; token: string }
  expect((await api.post('/api/users/login', { data: e2eStaff })).ok()).toBe(true)
  const order = (await (await api.get(`/api/orders?where[code][equals]=${code}&depth=0`)).json()).docs[0]
  expect((await api.post(`/api/orders/${order.id}/mark-paid-upi`, { data: { upiReference: `E2EINV${order.id}`, amountReceivedPaise: order.totalPaise } })).status()).toBe(200)
  return { id: order.id as number, code, token }
}

// Sizes in millimetres, measured in the browser (96 px = 1 inch = 25.4 mm).
const measure = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    const mm = 96 / 25.4
    const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() ?? null
    const sheet = box('.invoice-page')!
    const to = document.querySelector<HTMLElement>('.invoice-to')
    const size = (r: DOMRect | null) => (r ? { w: r.width / mm, h: r.height / mm } : null)
    return {
      sheet: size(sheet),
      cutTop: box('.invoice-cut') ? (box('.invoice-cut')!.top - sheet.top) / mm : null,
      from: size(box('.invoice-from')),
      to: size(box('.invoice-to')),
      toOverflows: to ? to.scrollHeight > to.clientHeight : null,
      footInside: to ? to.querySelector('.foot')!.getBoundingClientRect().bottom <= to.getBoundingClientRect().bottom + 0.5 : null,
    }
  })

test('staff print a paid hard-copy order: numbered invoice, cut line at 197 mm, two 88 × 76 mm labels, the address fits', async ({ page }) => {
  const { id, code } = await paidOrder(page.request, e2eProduct.slug, true)

  await page.goto(`/en/staff/orders/${id}/print`)
  await expect(page.getByRole('heading', { level: 1, name: 'INVOICE' })).toBeVisible()
  await expect(page.getByText(/^PS\/\d\d-\d\d\/\d{4,}$/)).toBeVisible()
  await expect(page.getByText('GST not applicable.')).toBeVisible()
  await expect(page.getByText('Paid by UPI')).toBeVisible()
  const to = page.getByTestId('label-to')
  await expect(to).toContainText(buyer.name)
  await expect(to).toContainText('600097')
  await expect(to).toContainText('+91 98765 43210')
  await expect(to).toContainText(`Order ${code}`)

  const m = await measure(page)
  expect(m.sheet!.w).toBeCloseTo(210, 0)
  expect(m.sheet!.h).toBeCloseTo(297, 0)
  expect(Math.abs(m.cutTop! - 197)).toBeLessThan(0.5)
  for (const label of [m.from!, m.to!]) {
    expect(Math.abs(label.w - 88)).toBeLessThan(0.3)
    expect(Math.abs(label.h - 76)).toBeLessThan(0.3)
  }
  expect(m.toOverflows).toBe(false)
  expect(m.footInside).toBe(true)

  // On paper: only the sheet. The site header, footer and the Print button stay off.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('header').first()).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden()
})

test("the customer's invoice: from the order link, without labels or their phone; a new invoice link replaces the old one", async ({ page, browser, baseURL }) => {
  const { id, code, token } = await paidOrder(page.request, e2eProduct.slug, true)

  // The order page offers the invoice once it is paid.
  // A separate browser context: the customer, with no staff login.
  const visitor = await (await browser.newContext({ baseURL })).newPage()
  await visitor.goto(`/en/order/${token}`)
  await visitor.getByRole('link', { name: 'View and print your invoice' }).click()
  await expect(visitor).toHaveURL(`/en/order/${token}/invoice`)
  await expect(visitor.getByRole('heading', { level: 1, name: 'INVOICE' })).toBeVisible()
  await expect(visitor.getByText(code)).toBeVisible()
  await expect(visitor.getByText('Cut here')).toHaveCount(0)
  await expect(visitor.getByTestId('label-to')).toHaveCount(0)
  expect(await visitor.locator('body').textContent()).not.toContain('98765')

  // "Send invoice on WhatsApp": a wa.me link to the customer carrying a fresh invoice link.
  const send = async () => {
    const res = await page.request.post(`/api/orders/${id}/invoice-link`)
    expect(res.status()).toBe(200)
    const url = new URL(((await res.json()) as { whatsappUrl: string }).whatsappUrl)
    expect(url.pathname).toBe('/919876543210')
    return new URL(/https?:\/\/\S+\/invoice/.exec(url.searchParams.get('text') ?? '')![0]).pathname
  }
  const first = await send()
  expect((await visitor.goto(first))!.status()).toBe(200)
  const second = await send()
  expect((await visitor.goto(first))!.status()).toBe(404)
  expect((await visitor.goto(second))!.status()).toBe(200)
})

test('nobody else can open the staff print page or make invoice links', async ({ page, playwright, baseURL }) => {
  const { id } = await paidOrder(page.request, e2eProduct.slug, true)
  const anon = await playwright.request.newContext({ baseURL })
  expect((await anon.get(`/en/staff/orders/${id}/print`)).status()).toBe(404)
  expect((await anon.post(`/api/orders/${id}/invoice-link`)).status()).toBe(403)
  expect((await anon.get(`/en/order/${'x'.repeat(43)}/invoice`)).status()).toBe(404)
})

test('a PDF-only order gets the invoice and no cut line or labels', async ({ page }) => {
  const { id } = await paidOrder(page.request, e2ePdfProduct.slug, false)
  await page.goto(`/en/staff/orders/${id}/print`)
  await expect(page.getByRole('heading', { level: 1, name: 'INVOICE' })).toBeVisible()
  await expect(page.getByText(e2ePdfProduct.title)).toBeVisible()
  await expect(page.getByText('Cut here')).toHaveCount(0)
  await expect(page.getByTestId('label-to')).toHaveCount(0)
})
