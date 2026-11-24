import { RichText } from '@payloadcms/richtext-lexical/react'
import config from '@payload-config'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { h2, section, wrap } from '@/components/home/styles'
import { Placeholder } from '@/components/placeholder'
import { getCopy } from '@/content/copy'
import { toImage } from '@/lib/catalogue/load-product'
import { pickLocalized } from '@/lib/content/localize'
import { getHome } from '@/lib/get-home'
import { isLocale, type Locale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return isLocale(lang) ? { title: `${getCopy(lang).about.title} · Passion Scribbles` } : {}
}

const other = (text: { lang: Locale }, page: Locale) => (text.lang === page ? undefined : text.lang)

// About (docs/05 6.3): her portrait and story, and the three brands in one line each. Words from
// admin → About page; the portrait and short story from admin → Home page. Missing words are marked.
export default async function AboutPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const payload = await getPayload({ config })
  const about = (locale: Locale) => payload.findGlobal({ slug: 'about', overrideAccess: true, depth: 0, locale, fallbackLocale: false })
  const [own, english, home] = await Promise.all([about(lang), lang === 'en' ? null : about('en'), getHome(lang)])
  const en = english ?? own

  const portrait = toImage(home.portrait)
  const story = pickLocalized(lang, own.story, en.story)
  const brands = [
    { name: 'Passion Scribbles', href: `/${lang}`, line: pickLocalized(lang, own.brands?.passionScribbles, en.brands?.passionScribbles) },
    { name: copy.brands.mpTutoringAcademy, href: `/${lang}/mp-tutoring-academy`, line: pickLocalized(lang, own.brands?.mpTutoringAcademy, en.brands?.mpTutoringAcademy) },
    { name: copy.brands.modernKannamma, href: `/${lang}/modern-kannamma`, line: pickLocalized(lang, own.brands?.modernKannamma, en.brands?.modernKannamma) },
  ]

  return (
    <>
      <section className={section}>
        <div className={`${wrap} grid items-start gap-8 md:grid-cols-[minmax(220px,400px)_1fr] md:gap-12`}>
          {portrait ? (
            <div className="relative aspect-[4/5] overflow-hidden rounded-card">
              <Image src={portrait.url} alt={portrait.alt} fill priority sizes="(min-width: 768px) 400px, 100vw" className="object-cover" />
            </div>
          ) : (
            <Placeholder label={copy.placeholder.portrait} ratio="4:5" />
          )}
          <div>
            <p className="label mb-3 text-storm">{copy.about.title}</p>
            <h1 className={`${h2} mb-2`}>Maimoon Prince</h1>
            <p className="mb-8 font-medium text-storm">{copy.product.teacherRoles}</p>
            {story ? (
              <div lang={other(story, lang)} className="rich max-w-[62ch]">
                <RichText data={story.value} />
              </div>
            ) : home.story?.trim() ? (
              <p className="max-w-[62ch]">{home.story}</p>
            ) : (
              <p className="text-storm">{copy.card.toConfirm}</p>
            )}
          </div>
        </div>
      </section>

      <section className={`${section} border-t border-mist`}>
        <div className={wrap}>
          <h2 className={`${h2} mb-8`}>{copy.about.brandsHeading}</h2>
          <ul className="grid divide-y divide-mist border-y border-mist md:grid-cols-3 md:divide-x md:divide-y-0">
            {brands.map((b) => (
              <li key={b.name} className="py-6 md:px-6 md:first:pl-0">
                <Link href={b.href} className="text-xl font-semibold underline-offset-4 hover:underline">
                  {b.name}
                </Link>
                <p lang={b.line ? other(b.line, lang) : undefined} className="mt-2 text-storm">
                  {b.line?.value ?? copy.card.toConfirm}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
