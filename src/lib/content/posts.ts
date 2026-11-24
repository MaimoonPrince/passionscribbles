import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { toImage } from '@/lib/catalogue/load-product'
import { pickLocalized, type Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'
import type { Post } from '@/payload-types'

// Server-only: published blog posts (plan R7 step 8), each text in the visitor's language or English.
export type PostSummary = {
  slug: string
  title: Localized<string>
  excerpt: Localized<string> | null
  cover: { url: string; alt: string } | null
  publishedAt: string
}
export type FullPost = PostSummary & { body: Localized<NonNullable<Post['body']>> | null }

async function find(lang: Locale, where: Where, limit: number) {
  const payload = await getPayload({ config })
  // overrideAccess false and no user: visitors' rules, so only published posts come back.
  const read = async (locale: Locale) =>
    (await payload.find({ collection: 'posts', where, locale, fallbackLocale: false, overrideAccess: false, depth: 1, limit, sort: '-publishedAt' })).docs
  const [own, english] = await Promise.all([read(lang), lang === 'en' ? null : read('en')])
  const en = new Map((english ?? own).map((p) => [p.id, p]))
  return own.flatMap((p): FullPost[] => {
    const e = en.get(p.id) ?? p
    const title = pickLocalized(lang, p.title, e.title)
    if (!title) return []
    return [
      {
        slug: p.slug,
        title,
        excerpt: pickLocalized(lang, p.excerpt, e.excerpt),
        cover: toImage(p.cover),
        publishedAt: p.publishedAt,
        body: pickLocalized(lang, p.body, e.body),
      },
    ]
  })
}

export async function getPosts(lang: Locale): Promise<PostSummary[]> {
  return (await find(lang, {}, 50)).map(({ body: _body, ...summary }) => summary)
}

export async function getPost(lang: Locale, slug: string): Promise<FullPost | null> {
  return (await find(lang, { slug: { equals: slug } }, 1))[0] ?? null
}
