import { ArrowRight, MessageCircle, Minus, Plus } from 'lucide-react'
import Link from 'next/link'

import { Reviews } from '@/components/content/reviews'
import { WorksGallery } from '@/components/content/works-gallery'
import { Portrait } from '@/components/portrait'
import { quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import { hasWorks, isReview, type PublicTestimonial } from '@/lib/content/testimonials'
import { faqJsonLd, type reviewBadge } from '@/lib/home'
import type { Locale } from '@/lib/i18n'

import { Accent, SectionHeading } from './accents'
import { section, wrap } from './styles'

// Items 7, 8, 9 and 11 of docs/05 section 6.2. Server components, still by default.

// 7 · Our students' work (D-056): Handwriting | Drawing, up to nine each on the home page. Not shown until there is one.
export function WorksSection({ copy, items }: { copy: Copy; items: PublicTestimonial[] }) {
  if (!hasWorks(items)) return null
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <SectionHeading className="mb-8">{copy.works.heading}</SectionHeading>
        <WorksGallery copy={copy} items={items} limit={9} />
      </div>
    </section>
  )
}

// 7b · What parents say (D-056): real reviews, the badge only from real numbers. Not shown until there is a review.
export function ReviewsSection({ copy, lang, items, badge }: { copy: Copy; lang: Locale; items: PublicTestimonial[]; badge: ReturnType<typeof reviewBadge> }) {
  if (!items.some(isReview)) return null
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <SectionHeading className="mb-8" swash="bg-mint">{copy.reviews.heading}</SectionHeading>
        <Reviews copy={copy} lang={lang} items={items} badge={badge} />
      </div>
    </section>
  )
}

// 8 · You'll learn from: portrait 4:5, name, roles, ~60 words, "Read her story".
export function TeacherSection({ lang, copy, portrait, story }: { lang: string; copy: Copy; portrait: { url: string; alt: string } | null; story: string | null }) {
  return (
    <section data-section className={section}>
      <div className={`${wrap} grid items-center gap-7 md:grid-cols-[minmax(220px,400px)_1fr] md:gap-12`}>
        <Portrait portrait={portrait} copy={copy} sizes="(min-width: 768px) 400px, 100vw" />
        <div>
          <p className="label mb-3 text-fg-2">{copy.product.teacherLabel}</p>
          <h2 className="text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.02em] text-fg">Maimoon Prince</h2>
          <p className="mb-5 mt-2 font-medium text-fg-2">{copy.product.teacherRoles}</p>
          {story?.trim() && <p className="mb-6 max-w-[62ch]">{story.trim()}</p>}
          <Link href={`/${lang}/about`} className={quietButton}>
            {copy.product.readStory}
            <ArrowRight aria-hidden className="size-[18px] shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  )
}

type Column = { heading: string; body: string | null; linkLabel: string; href: string }

// 9 · Perfect for: three cards, with Maimoon's heart flowers growing out of the last one.
export function PerfectFor({ lang, copy, columns }: { lang: string; copy: Copy; columns: Column[] }) {
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <div className="flex items-end justify-between gap-4 md:pr-8">
          <SectionHeading className="pb-8" swash="bg-blue">{copy.home.perfectHeading}</SectionHeading>
          <Accent name="heart-flowers" className="w-[clamp(104px,18vw,230px)] shrink-0" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {columns.map((c, i) => (
            <div key={i} className="rounded-card bg-surface p-6 shadow-card">
              <h3 className="mb-2 text-xl font-semibold">{c.heading}</h3>
              {c.body?.trim() && <p className="mb-4 text-fg-2">{c.body.trim()}</p>}
              <Link href={`/${lang}${c.href}`} className="inline-flex items-center gap-2 font-semibold underline underline-offset-4">
                {c.linkLabel}
                <ArrowRight aria-hidden className="size-[18px] shrink-0" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// 11 · Questions, answered: rounded cards, one open at a time (the <details name> group), then a
// WhatsApp line. Only the real questions from admin, with FAQPage structured data; none, no section.
export function HomeFaq({ lang, copy, items, whatsappNumber }: { lang: string; copy: Copy; items: { question: string; answer: string }[]; whatsappNumber: string | null }) {
  if (!items.length) return null
  const curiousHref = whatsappNumber ? `https://wa.me/${whatsappNumber}` : `/${lang}/contact`
  const jsonLd = faqJsonLd(items)
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <SectionHeading className="mb-7">{copy.home.faqHeading}</SectionHeading>
        <div className="flex max-w-[860px] flex-col gap-3">
          {items.map((f, i) => (
            <details key={i} name="home-faq" open={i === 0} className="group rounded-card border border-line bg-surface px-5 transition-shadow open:shadow-card sm:px-6">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {f.question}
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-pill bg-ground">
                  <Plus className="size-5 group-open:hidden" />
                  <Minus className="hidden size-5 group-open:block" />
                </span>
              </summary>
              <p className="mb-5 max-w-[62ch] whitespace-pre-line text-fg-2">{f.answer}</p>
            </details>
          ))}
        </div>
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
        <a href={curiousHref} className="mt-7 inline-flex items-center gap-2 font-semibold" {...(whatsappNumber ? { rel: 'noopener noreferrer', target: '_blank' } : {})}>
          <MessageCircle aria-hidden className="size-[18px] shrink-0" />
          {copy.home.stillCurious}
          <ArrowRight aria-hidden className="size-[18px] shrink-0" />
        </a>
      </div>
    </section>
  )
}
