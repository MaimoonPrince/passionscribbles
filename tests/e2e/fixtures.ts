import { getPayload } from 'payload'

import config from '../../src/payload.config'

// One clearly-labelled product the browser test can find. Removed again afterwards.
export const e2eProduct = {
  title: 'E2E Test Workbook',
  slug: 'e2e-test-workbook',
  pricePaise: 123400, // ₹1,234
}

// A PDF-only workbook, for the invoice of an order with nothing to post (R6).
export const e2ePdfProduct = {
  title: 'E2E Test PDF Workbook',
  slug: 'e2e-test-pdf-workbook',
  pricePaise: 49900, // ₹499
}

// CI only: a published Privacy page in English and no other language, to check that a Tamil or Hindi
// page marks the English fallback with lang="en" (R7).
export const e2ePrivacyTitle = 'E2E Privacy Policy'
const text = (t: string) => ({ type: 'text', text: t, format: 0, detail: 0, mode: 'normal', style: '', version: 1 })
const e2ePrivacyBody = {
  root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children: [{ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, children: [text('E2E privacy text.')] }] },
}

// CI only (the throwaway Postgres): a WhatsApp number so "Pay on WhatsApp" is offered, and a staff
// login for "Mark as paid (UPI)". Test values that exist only in that database, never anywhere real.
export const e2eWhatsappNumber = '919800000000'
export const e2eStaff = { email: 'e2e-staff@example.com', password: 'e2e-only-not-a-real-password' }

async function removeE2eProduct(payload: Awaited<ReturnType<typeof getPayload>>) {
  await payload.delete({ collection: 'products', where: { slug: { in: [e2eProduct.slug, e2ePdfProduct.slug] } }, overrideAccess: true })
}

export default async function globalSetup() {
  const payload = await getPayload({ config })
  await removeE2eProduct(payload)
  await payload.create({
    collection: 'products',
    overrideAccess: true,
    data: {
      title: e2eProduct.title,
      slug: e2eProduct.slug,
      published: true,
      variants: [{ label: 'Hard copy', format: 'hardcopy', sku: 'E2E-HC', pricePaise: e2eProduct.pricePaise, confirmed: false }],
    },
  })

  await payload.create({
    collection: 'products',
    overrideAccess: true,
    data: {
      title: e2ePdfProduct.title,
      slug: e2ePdfProduct.slug,
      published: true,
      variants: [{ label: 'PDF', format: 'pdf', sku: 'E2E-PDF', pricePaise: e2ePdfProduct.pricePaise, confirmed: false }],
    },
  })

  if (process.env.CI) {
    await payload.updateGlobal({ slug: 'settings', data: { whatsappNumber: e2eWhatsappNumber }, overrideAccess: true })
    const existing = await payload.find({ collection: 'users', where: { email: { equals: e2eStaff.email } }, overrideAccess: true })
    if (!existing.totalDocs) await payload.create({ collection: 'users', data: { ...e2eStaff, role: 'fulfilment' }, overrideAccess: true })
    await payload.delete({ collection: 'pages', where: { slug: { equals: 'privacy' } }, overrideAccess: true })
    await payload.create({ collection: 'pages', locale: 'en', data: { slug: 'privacy', published: true, title: e2ePrivacyTitle, body: e2ePrivacyBody as never }, overrideAccess: true })
  }
  return async () => removeE2eProduct(payload)
}
