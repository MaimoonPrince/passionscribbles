import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { FindForm } from '@/components/order/find-form'
import { getCopy } from '@/content/copy'
import { isLocale } from '@/lib/i18n'

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  return { title: `${getCopy(lang).find.title} · Passion Scribbles`, robots: { index: false } }
}

// "Find my order" (docs/02 section 7): for a buyer who lost their private order link.
export default async function FindOrderPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const words = getCopy(lang).find

  return (
    <div className="mx-auto grid max-w-[560px] gap-6 px-4 py-10">
      <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">{words.title}</h1>
      <p>{words.intro}</p>
      <FindForm lang={lang} words={words} />
    </div>
  )
}
