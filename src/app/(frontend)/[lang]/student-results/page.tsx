import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Reviews } from '@/components/content/reviews'
import { StoryCards } from '@/components/content/story-cards'
import { WorksGallery } from '@/components/content/works-gallery'
import { SectionHeading } from '@/components/home/accents'
import { h2, section, wrap } from '@/components/home/styles'
import { getCopy } from '@/content/copy'
import { getPublicTestimonials, hasWorks, isReview, isStory } from '@/lib/content/testimonials'
import { getHome } from '@/lib/get-home'
import { reviewBadge } from '@/lib/home'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ course?: string }> }

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { lang } = await params
  return isLocale(lang) ? { title: `${getCopy(lang).results.title} · Passion Scribbles` } : {}
}

// Student Results (docs/05 6.3): the before/after wall, filterable by course, and the stories. Only
// testimonials that pass the consent check (src/lib/content/testimonials.ts); one plain line until then.
export default async function StudentResultsPage({ params, searchParams }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const { course } = await searchParams
  const copy = getCopy(lang)
  const [all, home] = await Promise.all([getPublicTestimonials(lang), getHome(lang)])
  const reviews = all.filter(isReview)

  const courses = [...new Map(all.flatMap((t) => (t.course ? [[t.course.slug, t.course.title] as const] : []))).entries()]
  const chosen = courses.some(([slug]) => slug === course) ? course : null
  const shown = chosen ? all.filter((t) => t.course?.slug === chosen) : all
  const stories = shown.filter(isStory)
  const pill = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-pill border px-4 font-semibold ${active ? 'border-blue bg-blue text-cream' : 'border-line bg-surface text-fg hover:border-fg'}`

  return (
    <>
      <section className={section}>
        <div className={wrap}>
          <SectionHeading as="h1" className="mb-6">{copy.results.title}</SectionHeading>
          <p className="mb-8 max-w-[62ch] text-lg text-fg-2">{copy.results.intro}</p>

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

          {hasWorks(shown) ? <WorksGallery copy={copy} items={shown} /> : <p className="text-fg-2">{copy.results.empty}</p>}
        </div>
      </section>

      {stories.length > 0 && (
        <section className="rounded-t-card bg-night pb-[88px] pt-16 text-cream">
          <div className={wrap}>
            <h2 className={`${h2} mb-8 !text-cream`}>{copy.results.storiesHeading}</h2>
            <StoryCards copy={copy} lang={lang} stories={stories} />
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className={section}>
          <div className={wrap}>
            <h2 className={`${h2} mb-8`}>{copy.reviews.heading}</h2>
            <Reviews copy={copy} lang={lang} items={reviews} badge={reviewBadge(home.reviewSummary)} />
          </div>
        </section>
      )}
    </>
  )
}
