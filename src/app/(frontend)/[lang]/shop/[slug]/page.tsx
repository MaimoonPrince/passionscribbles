import config from '@payload-config'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { getCopy } from '@/content/copy'
import { isLocale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

export const dynamic = 'force-dynamic'

// Temporary product page; R3 replaces it with /[lang]/workbooks/[slug] and a 308 from here.
export default async function ProductPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)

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
    <div className="mx-auto max-w-[1200px] px-4 py-10">
      <p className="mb-4">
        <Link className="underline" href={`/${lang}`}>
          {copy.shop.allWorkbooks}
        </Link>
      </p>
      <h1 className="mb-6 text-3xl font-extrabold text-slate">{product.title}</h1>
      <ul className="space-y-2">
        {product.variants.map((v) => (
          <li key={v.id}>
            {v.label}: <strong>{formatInr(v.pricePaise)}</strong>
            {!v.confirmed && <span className="ml-2 text-sm text-storm">{copy.shop.priceToConfirm}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
