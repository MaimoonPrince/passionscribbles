import config from '@payload-config'
import { getPayload } from 'payload'

import type { Locale } from '@/lib/i18n'

// Server-only: one published workbook or course for its product page (docs/05 section 7.3).

type Media = { url?: string | null; alt?: string | null } | number | null | undefined
export const toImage = (m: Media) => (m && typeof m === 'object' && m.url ? { url: m.url, alt: m.alt ?? '' } : null)

export async function getWorkbook(lang: Locale, slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'products', overrideAccess: false, locale: lang, depth: 1, limit: 1, where: { slug: { equals: slug } } })
  return docs[0] ?? null
}

export async function getCourse(lang: Locale, slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'courses', overrideAccess: false, locale: lang, depth: 1, limit: 1, where: { slug: { equals: slug } } })
  const course = docs[0]
  if (!course) return null
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString()
  const batches = await payload.find({
    collection: 'batches',
    overrideAccess: false,
    locale: lang,
    depth: 0,
    limit: 50,
    sort: 'startDate',
    where: { and: [{ course: { equals: course.id } }, { startDate: { greater_than_equal: today } }] },
  })
  return { course, batches: batches.docs }
}
