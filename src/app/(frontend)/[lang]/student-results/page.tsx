import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PairSlider, PlaceholderPair, StoryCard } from '@/components/content/testimonial-views'
import { h2, section, wrap } from '@/components/home/styles'
import { getCopy } from '@/content/copy'
import { getPublicTestimonials } from '@/lib/content/testimonials'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ course?: string }> }

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { lang } = await params
  return isLocale(lang) ? { title: `${getCopy(lang).results.title} · Passion Scribbles` } : {}
}

// Student Results (docs/05 6.3): the before/after wall, filterable by course, and the stories. Only
// testimonials that pass the consent check (src/lib/content/testimonials.ts); placeholders until then.
export default async function StudentResultsPage({ params, searchParams }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const { course } = await searchParams
  const copy = getCopy(lang)
  const all = await getPublicTestimonials(lang)

  const courses = [...new Map(all.flatMap((t) => (t.course ? [[t.course.slug, t.course.title] as const] : []))).entries()]
  const chosen = courses.some(([slug]) => slug === course) ? course : null
  const shown = chosen ? all.filter((t) => t.course?.slug === chosen) : all
  const pairs = shown.filter((t) => t.before && t.after)
  const stories = shown.filter((t) => t.quote)
  const pill = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-pill border px-4 font-semibold ${active ? 'border-slate bg-slate text-paper' : 'border-mist bg-paper-2 text-ink hover:border-slate'}`

  return (
    <>
      <section className={section}>
        <div className={wrap}>
          <h1 className={`${h2} mb-4`}>{copy.results.title}</h1>
          <p className="mb-8 max-w-[62ch] text-lg text-storm">{copy.results.intro}</p>

          {courses.length > 1 && (
            <nav aria-label={copy.results.filterLabel} className="mb-8 flex flex-wrap gap-2">
              <Link href={`/${lang}/student-results`} aria-current={chosen ? undefined : 'page'} className={pill(!chosen)}>
                {copy.results.all}
              </Link>
              {courses.map(([slug, title]) => (
                <Link key={slug} href={`/${lang}/student-results?course=${encodeURIComponent(slug)}`} aria-current={chosen === slug ? 'page' : undefined} className={pill(chosen === slug)}>
                  {title}
                </Link>
              ))}
            </nav>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
            {pairs.map((t) => (
              <PairSlider key={t.id} t={t} copy={copy} />
            ))}
            {!all.length && Array.from({ length: 6 }, (_, i) => <PlaceholderPair key={i} copy={copy} />)}
          </div>
        </div>
      </section>

      {stories.length > 0 && (
        <section className="rounded-t-card bg-slate pb-[88px] pt-16 text-paper">
          <div className={wrap}>
            <h2 className={`${h2} mb-8 !text-paper`}>{copy.results.storiesHeading}</h2>
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
              {stories.map((t) => (
                <StoryCard key={t.id} t={t} lang={lang} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
