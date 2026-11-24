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
  }
  return async () => removeE2eProduct(payload)
}
