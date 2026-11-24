import config from '@payload-config'
import { getPayload } from 'payload'

import type { PageSlug } from '@/collections/Pages'
import { pickLocalized, type Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'
import type { Page } from '@/payload-types'

// Server-only: one published page from admin → Pages (plan R7 step 2), each field in the visitor's
// language or English, marked with the language it came in.
export type LoadedPage = {
  title: Localized<string> | null
  body: Localized<NonNullable<Page['body']>> | null
  sentence: Localized<string> | null
  version: string | null
  updatedOn: string | null
}

export async function getPage(lang: Locale, slug: PageSlug): Promise<LoadedPage | null> {
  const payload = await getPayload({ config })
  // overrideAccess false and no user: visitors' rules, so only a published page comes back.
  const find = async (locale: Locale) =>
    (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, locale, fallbackLocale: false, overrideAccess: false, depth: 0, limit: 1 })).docs[0] ?? null
  const [own, english] = await Promise.all([find(lang), lang === 'en' ? null : find('en')])
  if (!own) return null
  const en = english ?? own
  return {
    title: pickLocalized(lang, own.title, en.title),
    body: pickLocalized(lang, own.body, en.body),
    sentence: pickLocalized(lang, own.sentence, en.sentence),
    version: own.version ?? null,
    updatedOn: own.updatedOn ?? null,
  }
}
