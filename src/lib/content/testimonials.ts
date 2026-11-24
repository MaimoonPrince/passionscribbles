import config from '@payload-config'
import { getPayload } from 'payload'

import { toImage } from '@/lib/catalogue/load-product'
import { publishProblem, type ConsentLike } from '@/lib/content/consent'
import { pickLocalized, type Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'

// Testimonials for the website (plan R7 step 5). Each is checked against its consent record again
// here, at read time, so a withdrawn or narrowed consent takes it off every page even if a save hook
// was ever skipped. Shown fields are picked by name: the internal label and the consent record
// (a parent's name and contact) never reach a page.

type Image = { url: string; alt: string } | null
export type TestimonialDoc = {
  id: number | string
  kind: 'quote' | 'before-after'
  label?: string | null
  quote?: string | null
  firstName?: string | null
  area?: string | null
  grade?: string | null
  showsFace?: boolean | null
  published?: boolean | null
  course?: { title?: string | null; slug?: string | null } | number | null
  product?: unknown
  before?: Image | unknown
  after?: Image | unknown
  consent?: ConsentLike | number | Record<string, unknown> | null
}

export type PublicTestimonial = {
  id: number | string
  kind: 'quote' | 'before-after'
  quote: Localized<string> | null
  firstName: string | null
  area: string | null
  grade: Localized<string> | null
  course: { title: string; slug: string } | null
  before: Image
  after: Image
}

const consentOf = (c: TestimonialDoc['consent']): ConsentLike =>
  c && typeof c === 'object' && 'mayShow' in c ? (c as NonNullable<ConsentLike>) : null

// `english` holds the English text of the localized fields, for the fallback.
export function toPublicTestimonial(t: TestimonialDoc, lang: Locale, english: { quote?: string | null; grade?: string | null }): PublicTestimonial | null {
  if (publishProblem(t, consentOf(t.consent)) || !t.published) return null
  const before = toImage(t.before as never)
  const after = toImage(t.after as never)
  const pair = before && after // a half pair would mislead; show the words only
  const course = t.course && typeof t.course === 'object' && t.course.title && t.course.slug ? { title: t.course.title, slug: t.course.slug } : null
  return {
    id: t.id,
    kind: t.kind,
    quote: pickLocalized(lang, t.quote, english.quote),
    firstName: t.firstName?.trim() || null,
    area: t.area?.trim() || null,
    grade: pickLocalized(lang, t.grade, english.grade),
    course,
    before: pair ? before : null,
    after: pair ? after : null,
  }
}

// Server only. The consent records are read with overrideAccess, only to check them here.
export async function getPublicTestimonials(lang: Locale): Promise<PublicTestimonial[]> {
  const payload = await getPayload({ config })
  const find = async (locale: Locale) =>
    (await payload.find({ collection: 'testimonials', where: { published: { equals: true } }, locale, fallbackLocale: false, overrideAccess: true, depth: 1, limit: 100, sort: '-updatedAt' })).docs
  const [own, english] = await Promise.all([find(lang), lang === 'en' ? null : find('en')])
  const en = new Map((english ?? own).map((d) => [d.id, d]))
  return own.flatMap((d) => {
    const e = en.get(d.id)
    const t = toPublicTestimonial(d as unknown as TestimonialDoc, lang, { quote: e?.quote, grade: e?.grade })
    return t ? [t] : []
  })
}
