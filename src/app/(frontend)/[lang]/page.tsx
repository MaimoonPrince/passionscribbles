import { notFound } from 'next/navigation'

import { FreeSheet } from '@/components/home/free-sheet'
import { HeroLettering } from '@/components/home/hero-lettering'
import { HomeMotion } from '@/components/home/home-motion'
import { BrandsBand } from '@/components/home/brands-band'
import { HomeFaq, PerfectFor, ReviewsSection, TeacherSection, WorksSection } from '@/components/home/lower-sections'
import { FeaturedOffer, StoriesSlab } from '@/components/home/offer-and-stories'
import { Clips } from '@/components/home/clips'
import { DrawingBand } from '@/components/home/drawing-band'
import { HomePromise } from '@/components/home/promise'
import { Listing } from '@/components/listing/listing'
import { getCopy } from '@/content/copy'
import { toImage } from '@/lib/catalogue/load-product'
import { getBrandLines } from '@/lib/content/brands'
import { heroColumn } from '@/lib/content/hero-columns'
import { getPublicTestimonials } from '@/lib/content/testimonials'
import { getHome } from '@/lib/get-home'
import { reviewBadge } from '@/lib/home'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// The home page (docs/08 section 6; D-055 to D-057): night hero with its moving columns, promise,
// listing, featured offer, Drawing band, student flip cards, students' work, parents' reviews, clips of her writing, teacher,
// "perfect for", brands, free sheet, FAQ. Words and pictures come from admin → Home page.
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const [home, settings, testimonials, brands] = await Promise.all([getHome(lang), getPublicSettings(), getPublicTestimonials(lang), getBrandLines(lang, copy)])

  const columns = (home.perfectFor?.length === 3 ? home.perfectFor : null)?.map((c) => ({ heading: c.heading, body: c.body, linkLabel: c.linkLabel ?? '', href: c.linkHref ?? '/courses' })) ??
    copy.home.perfect.map((c) => ({ ...c, body: null }))

  return (
    <>
      <div aria-hidden className="wallpaper" />
      <h1 className="sr-only">{copy.home.h1}</h1>
      <HeroLettering lang={lang} copy={copy} columns={{ handwriting: heroColumn(home.heroHandwriting), drawings: heroColumn(home.heroDrawings) }} />
      <HomePromise copy={copy} paragraph={home.promise ?? null} reasons={(home.reasons ?? []).map((r) => r.text)} />
      <Listing lang={lang} initial="workbooks" navigate={false} />
      <FeaturedOffer lang={lang} offer={home.offer} />
      <DrawingBand copy={copy} />
      <StoriesSlab copy={copy} lang={lang} stories={testimonials} />
      <WorksSection copy={copy} items={testimonials} />
      <ReviewsSection copy={copy} lang={lang} items={testimonials} badge={reviewBadge(home.reviewSummary)} />
      <Clips copy={copy} />
      <TeacherSection lang={lang} copy={copy} portrait={toImage(home.portrait)} story={home.story ?? null} />
      <PerfectFor lang={lang} copy={copy} columns={columns} />
      <BrandsBand lang={lang} copy={copy} brands={brands} />
      <FreeSheet copy={copy} hasSheet={Boolean(home.freeSheet)} />
      <HomeFaq lang={lang} copy={copy} items={home.faq ?? []} whatsappNumber={settings.whatsappNumber} />
      <HomeMotion />
    </>
  )
}
