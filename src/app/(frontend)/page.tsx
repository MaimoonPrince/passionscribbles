import config from '@payload-config'
import Link from 'next/link'
import { getPayload } from 'payload'

import { formatInr } from '@/lib/money'

// Read from the database on every request (never baked in at build time).
export const dynamic = 'force-dynamic'

// Phase 1 walking skeleton: plain on purpose. The designed home page comes in phase 3.
export default async function HomePage() {
  const payload = await getPayload({ config })
  const { docs: products } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    depth: 0,
    limit: 50,
    sort: 'title',
  })

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Passion Scribbles</h1>
      <h2 className="mb-3 text-xl">Workbooks</h2>
      {products.length === 0 ? (
        <p>No workbooks yet.</p>
      ) : (
        <ul className="space-y-2">
          {products.map((p) => (
            <li key={p.id}>
              <Link className="underline" href={`/shop/${p.slug}`}>
                {p.title}
              </Link>{' '}
              <span className="text-muted-foreground">from {formatInr(Math.min(...p.variants.map((v) => v.pricePaise)))}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
