import config from '@payload-config'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { getCopy } from '@/content/copy'
import { isLocale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

// Read from the database on every request (never baked in at build time).
export const dynamic = 'force-dynamic'

// Temporary home inside the new shell: the listing and home sections arrive in R3 and R4.
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)

  const payload = await getPayload({ config })
  const { docs: products } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    depth: 0,
    limit: 50,
    sort: 'title',
  })

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <h1 className="mb-6 text-3xl font-extrabold text-slate">{copy.meta.title}</h1>
      <h2 className="mb-3 text-xl font-semibold">{copy.shop.workbooks}</h2>
      {products.length === 0 ? (
        <p>{copy.shop.none}</p>
      ) : (
        <ul className="space-y-2">
          {products.map((p) => (
            <li key={p.id}>
              <Link className="underline" href={`/${lang}/shop/${p.slug}`}>
                {p.title}
              </Link>{' '}
              <span className="text-storm">
                {copy.shop.from} {formatInr(Math.min(...p.variants.map((v) => v.pricePaise)))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
