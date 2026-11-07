import config from '@payload-config'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { formatInr } from '@/lib/money'

export const dynamic = 'force-dynamic'

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  const product = docs[0]
  if (!product) notFound()

  return (
    <>
      <p className="mb-4">
        <Link className="underline" href="/">
          ← All workbooks
        </Link>
      </p>
      <h1 className="mb-6 text-3xl font-semibold">{product.title}</h1>
      <ul className="space-y-2">
        {product.variants.map((v) => (
          <li key={v.id}>
            {v.label}: <strong>{formatInr(v.pricePaise)}</strong>
            {!v.confirmed && <span className="ml-2 text-sm text-amber-700">(price to be confirmed)</span>}
          </li>
        ))}
      </ul>
    </>
  )
}
