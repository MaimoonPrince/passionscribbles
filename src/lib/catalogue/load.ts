import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { getCopy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'

import { courseMeta, priceLabel, proofItems, splitBySubject, workbookMeta, type MetaItem } from './card'

// Server-only: published workbooks and courses, shaped for the listing card (docs/05 section 7.2).
export type CardData = {
  key: string
  href: string
  title: string
  description: string | null
  cover: { url: string; alt: string } | null
  coverLabel: string
  badge: { kind: 'best-seller' | 'new' | 'pdf'; label: string } | null
  meta: MetaItem[]
  proof: string[]
  price: string
  priceToConfirm: boolean // true while the founder hasn't confirmed the price (shown as "Price may change")
  cta: string
}

type Media = { url?: string | null; alt?: string | null } | number | null | undefined
const media = (m: Media) => (m && typeof m === 'object' && m.url ? { url: m.url, alt: m.alt ?? '' } : null)

export const getListing = cache(async (lang: Locale) => {
  const copy = getCopy(lang)
  const payload = await getPayload({ config })
  const common = { overrideAccess: false, locale: lang, limit: 100 } as const
  const [products, courses, batches] = await Promise.all([
    payload.find({ collection: 'products', ...common, depth: 1, sort: 'title' }),
    payload.find({ collection: 'courses', ...common, depth: 1, sort: 'title' }),
    payload.find({
      collection: 'batches',
      ...common,
      depth: 0,
      sort: 'startDate',
      where: { startDate: { greater_than_equal: new Date(new Date().setHours(0, 0, 0, 0)).toISOString() } },
    }),
  ])

  const nextBatch = new Map<string, (typeof batches.docs)[number]>()
  for (const b of batches.docs) {
    const id = String(typeof b.course === 'object' ? b.course.id : b.course)
    if (!nextBatch.has(id)) nextBatch.set(id, b)
  }

  const badgeOf = (kind?: string | null) =>
    kind && kind !== 'none' ? { kind: kind as 'best-seller' | 'new' | 'pdf', label: copy.card.badges[kind as 'pdf'] } : null

  const workbooks: CardData[] = products.docs.map((p) => ({
    key: `w-${p.id}`,
    href: `/${lang}/workbooks/${p.slug}`,
    title: p.title,
    description: p.description ?? null,
    cover: media(p.cover),
    coverLabel: copy.placeholder.workbookCover,
    badge: badgeOf(p.badge),
    meta: workbookMeta({ pages: p.pages, language: p.language, style: p.style, ageRange: p.ageRange }, copy),
    proof: proofItems(p, copy),
    price: priceLabel(p.variants.map((v) => v.pricePaise), Boolean(p.outOfStock), copy),
    priceToConfirm: p.variants.some((v) => !v.confirmed),
    cta: copy.card.viewWorkbook,
  }))

  const bySubject = splitBySubject(courses.docs)
  const courseCard = (c: (typeof courses.docs)[number]): CardData => ({
    key: `c-${c.id}`,
    href: `/${lang}/courses/${c.slug}`,
    title: c.title,
    description: c.description ?? null,
    cover: media(c.cover),
    coverLabel: copy.card.coursePhoto,
    badge: badgeOf(c.badge),
    meta: courseMeta(c, nextBatch.get(String(c.id)) ?? null, lang, copy),
    proof: proofItems(c, copy),
    price: c.feePaise != null ? priceLabel([c.feePaise], false, copy) : copy.card.askFee,
    priceToConfirm: c.feePaise != null && !c.feeConfirmed,
    cta: copy.card.viewCourse,
  })

  return { workbooks, courses: bySubject.courses.map(courseCard), drawing: bySubject.drawing.map(courseCard) }
})
