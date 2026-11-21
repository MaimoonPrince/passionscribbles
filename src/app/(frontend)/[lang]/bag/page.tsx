import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BagContents } from '@/components/bag/bag-contents'
import { getCopy } from '@/content/copy'
import { isLocale } from '@/lib/i18n'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  return { title: `${getCopy(lang).bag.title} · Passion Scribbles`, robots: { index: false } }
}

// The bag as a page (docs/05 8.1). The contents are read from the bag cookie in the browser.
export default async function BagPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)

  return (
    <div className="mx-auto grid max-w-[680px] gap-8 px-4 py-10">
      <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">{copy.bag.title}</h1>
      <BagContents lang={lang} words={{ ...copy.bag, formats: copy.product.formats, styles: copy.card.styles }} />
    </div>
  )
}
