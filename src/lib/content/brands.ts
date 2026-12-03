import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { Copy } from '@/content/copy'
import { pickLocalized, type Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'
import type { About } from '@/payload-types'

// The three brands with one line each, from admin → About page (in the visitor's language, else English).
export type BrandLine = { key: 'passionScribbles' | 'mpTutoringAcademy' | 'modernKannamma'; name: string; href: string; line: Localized<string> | null }

export function brandList(lang: Locale, copy: Copy, own: About['brands'], en: About['brands']): BrandLine[] {
  return [
    { key: 'passionScribbles', name: 'Passion Scribbles', href: `/${lang}`, line: pickLocalized(lang, own?.passionScribbles, en?.passionScribbles) },
    { key: 'mpTutoringAcademy', name: copy.brands.mpTutoringAcademy, href: `/${lang}/mp-tutoring-academy`, line: pickLocalized(lang, own?.mpTutoringAcademy, en?.mpTutoringAcademy) },
    { key: 'modernKannamma', name: copy.brands.modernKannamma, href: `/${lang}/modern-kannamma`, line: pickLocalized(lang, own?.modernKannamma, en?.modernKannamma) },
  ]
}

export const getBrandLines = cache(async (lang: Locale, copy: Copy) => {
  const payload = await getPayload({ config })
  const about = (locale: Locale) => payload.findGlobal({ slug: 'about', overrideAccess: true, depth: 0, locale, fallbackLocale: false })
  const [own, english] = await Promise.all([about(lang), lang === 'en' ? null : about('en')])
  return brandList(lang, copy, own.brands, (english ?? own).brands)
})
