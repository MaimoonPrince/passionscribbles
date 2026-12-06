import { ArrowRight, MessageCircle, Minus, Plus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Reviews } from '@/components/content/reviews'
import { WorksGallery } from '@/components/content/works-gallery'
import { Placeholder } from '@/components/placeholder'
import { quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'
import { faqJsonLd, type reviewBadge } from '@/lib/home'
import type { Locale } from '@/lib/i18n'

import { h2, section, wrap } from './styles'

// Items 7, 8, 9 and 11 of docs/05 section 6.2. Server components, still by default.

// 7 · Our students' work (D-056): Handwriting | Drawing, up to nine each on the home page.
export function WorksSection({ copy, items }: { copy: Copy; items: PublicTestimonial[] }) {
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-8`}>{copy.works.heading}</h2>
        <WorksGallery copy={copy} items={items} limit={9} />
      </div>
    </section>
  )
}

// 7b · What parents say (D-056): real reviews, the badge only from real numbers.
export function ReviewsSection({ copy, lang, items, badge }: { copy: Copy; lang: Locale; items: PublicTestimonial[]; badge: ReturnType<typeof reviewBadge> }) {
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-8`}>{copy.reviews.heading}</h2>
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
        {portrait ? (
          <div className="relative aspect-[4/5] overflow-hidden rounded-card">
            <Image src={portrait.url} alt={portrait.alt} fill sizes="(min-width: 768px) 400px, 100vw" className="object-cover" />
          </div>
        ) : (
          <Placeholder label={copy.placeholder.portrait} ratio="4:5" />
        )}
        <div>
          <p className="label mb-3 text-fg-2">{copy.product.teacherLabel}</p>
          <h2 className="text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.02em] text-fg">Maimoon Prince</h2>
          <p className="mb-5 mt-2 font-medium text-fg-2">{copy.product.teacherRoles}</p>
          <p className="mb-6 max-w-[62ch]">{story?.trim() || <span className="text-fg-2">{copy.card.toConfirm}</span>}</p>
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

// 9 · Perfect for: three plain columns divided by mist hairlines, not boxed cards.
export function PerfectFor({ lang, copy, columns }: { lang: string; copy: Copy; columns: Column[] }) {
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-10`}>{copy.home.perfectHeading}</h2>
        <div className="grid divide-y divide-line border-y border-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {columns.map((c, i) => (
            <div key={i} className="py-6 md:px-6 md:first:pl-0">
              <h3 className="mb-2 text-xl font-semibold">{c.heading}</h3>
              <p className="mb-4 text-fg-2">{c.body?.trim() || copy.card.toConfirm}</p>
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
// WhatsApp line. FAQPage structured data only for the real questions from admin.
export function HomeFaq({ lang, copy, items, whatsappNumber }: { lang: string; copy: Copy; items: { question: string; answer: string }[]; whatsappNumber: string | null }) {
  const curiousHref = whatsappNumber ? `https://wa.me/${whatsappNumber}` : `/${lang}/contact`
  const jsonLd = faqJsonLd(items)
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-7`}>{copy.home.faqHeading}</h2>
        <div className="flex max-w-[860px] flex-col gap-3">
          {items.length ? (
            items.map((f, i) => (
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
            ))
          ) : (
            <p className="rounded-card border border-dashed border-line bg-surface p-5 text-fg-2">{copy.card.toConfirm}</p>
          )}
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
