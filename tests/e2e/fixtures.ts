import { getPayload } from 'payload'

import config from '../../src/payload.config'

// One clearly-labelled product the browser test can find. Removed again afterwards.
export const e2eProduct = {
  title: 'E2E Test Workbook',
  slug: 'e2e-test-workbook',
  pricePaise: 123400, // ₹1,234
}

async function removeE2eProduct(payload: Awaited<ReturnType<typeof getPayload>>) {
  await payload.delete({ collection: 'products', where: { slug: { equals: e2eProduct.slug } }, overrideAccess: true })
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
  return async () => removeE2eProduct(payload)
}
