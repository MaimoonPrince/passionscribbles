import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import type { PageSlug } from '@/collections/Pages'
import { getCopy } from '@/content/copy'
import { getPage } from '@/lib/content/pages'
import { isLocale, type Locale } from '@/lib/i18n'

type PolicySlug = Extract<PageSlug, 'shipping' | 'refunds' | 'privacy' | 'terms'>
type Props = { params: Promise<{ lang: string }> }

// The four policy pages (docs/05 6.3; plan R7 step 2), written in admin → Pages. Until one is
// published, the page says so with a [to confirm] note rather than inventing a policy.
// Fallback English text carries lang="en" on a Tamil or Hindi page.

const otherLang = (text: { lang: Locale }, page: Locale) => (text.lang === page ? undefined : text.lang)

const dateIn = (lang: Locale, iso: string) =>
  new Intl.DateTimeFormat(`${lang}-IN`, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export function policyMetadata(slug: PolicySlug) {
  return async ({ params }: Props): Promise<Metadata> => {
    const { lang } = await params
    if (!isLocale(lang)) return {}
    return { title: `${getCopy(lang).footer[slug]} · Passion Scribbles` }
  }
}

export function policyPage(slug: PolicySlug) {
  return async function PolicyPage({ params }: Props) {
    const { lang } = await params
    if (!isLocale(lang)) notFound()
    const copy = getCopy(lang)
    const page = await getPage(lang, slug)
    const title = page?.title ?? { value: copy.footer[slug], lang }

    return (
      <article className="mx-auto max-w-[760px] px-4 py-12">
        <h1 lang={otherLang(title, lang)} className="mb-3 text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">
          {title.value}
        </h1>
        {(page?.updatedOn || page?.version) && (
          <p className="mb-8 text-sm text-storm">
            {[page.updatedOn && copy.policy.updated.replace('{date}', dateIn(lang, page.updatedOn)), page.version && copy.policy.version.replace('{version}', page.version)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {page?.body ? (
          <div lang={otherLang(page.body, lang)} className="rich">
            <RichText data={page.body.value} />
          </div>
        ) : (
          <p className="text-storm">{copy.policy.pending}</p>
        )}
      </article>
    )
  }
}
