import { notFound } from 'next/navigation'

import { FreeSheet } from '@/components/home/free-sheet'
import { HeroLettering } from '@/components/home/hero-lettering'
import { HomeMotion } from '@/components/home/home-motion'
import { BrandsBand } from '@/components/home/brands-band'
import { BeforeAfterWall, HomeFaq, PerfectFor, TeacherSection } from '@/components/home/lower-sections'
import { FeaturedOffer, StoriesSlab } from '@/components/home/offer-and-stories'
import { DrawingBand } from '@/components/home/drawing-band'
import { HomePromise } from '@/components/home/promise'
import { ProofReel, type ReelTile } from '@/components/home/proof-reel'
import { Listing } from '@/components/listing/listing'
import { getCopy } from '@/content/copy'
import { toImage } from '@/lib/catalogue/load-product'
import { getBrandLines } from '@/lib/content/brands'
import { getPublicTestimonials } from '@/lib/content/testimonials'
import { getHome } from '@/lib/get-home'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// The home page in the order of docs/08 section 6 (funwithdrawing's rhythm): night hero, reel, promise,
// listing, Drawing band, stories, wall, teacher, brands, FAQ. The featured offer, "perfect for" and free
// sheet from docs/05 stay where they fit. Words and pictures come from admin → Home page.
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const [home, settings, testimonials, brands] = await Promise.all([getHome(lang), getPublicSettings(), getPublicTestimonials(lang), getBrandLines(lang, copy)])

  const tiles: ReelTile[] = (home.proofReel ?? []).flatMap((t) => {
    const img = toImage(t.image)
    return img ? [{ ...img, kind: t.kind }] : []
  })
  const columns = (home.perfectFor?.length === 3 ? home.perfectFor : null)?.map((c) => ({ heading: c.heading, body: c.body, linkLabel: c.linkLabel ?? '', href: c.linkHref ?? '/courses' })) ??
    copy.home.perfect.map((c) => ({ ...c, body: null }))

  return (
    <>
      <h1 className="sr-only">{copy.home.h1}</h1>
      <HeroLettering lang={lang} copy={copy} />
      <ProofReel tiles={tiles} copy={copy} />
      <HomePromise copy={copy} paragraph={home.promise ?? null} reasons={(home.reasons ?? []).map((r) => r.text)} />
      <Listing lang={lang} initial="workbooks" navigate={false} />
      <FeaturedOffer lang={lang} offer={home.offer} />
      <DrawingBand copy={copy} />
      <StoriesSlab copy={copy} lang={lang} stories={testimonials} />
      <BeforeAfterWall copy={copy} pairs={testimonials} />
      <TeacherSection lang={lang} copy={copy} portrait={toImage(home.portrait)} story={home.story ?? null} />
      <PerfectFor lang={lang} copy={copy} columns={columns} />
      <BrandsBand lang={lang} copy={copy} brands={brands} />
      <FreeSheet copy={copy} hasSheet={Boolean(home.freeSheet)} />
      <HomeFaq lang={lang} copy={copy} items={home.faq ?? []} whatsappNumber={settings.whatsappNumber} />
      <HomeMotion />
    </>
  )
}
