import { ArrowRight, ChevronDown, MessageCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { PairSlider, PlaceholderPair } from '@/components/content/testimonial-views'
import { Placeholder } from '@/components/placeholder'
import { quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'

import { h2, section, wrap } from './styles'

// Items 7, 8, 9 and 11 of docs/05 section 6.2. Server components, still by default.

// 7 · Before/after wall: 2 columns on phones, 3 from 1024px, each a slider. Real pairs (with consent),
// up to six; until there are any, both sides are placeholders.
export function BeforeAfterWall({ copy, pairs }: { copy: Copy; pairs: PublicTestimonial[] }) {
  const real = pairs.filter((t) => t.before && t.after).slice(0, 6)
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-8`}>{copy.home.wallHeading}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
          {real.map((t) => (
            <PairSlider key={t.id} t={t} copy={copy} />
          ))}
          {!real.length && Array.from({ length: 6 }, (_, i) => <PlaceholderPair key={i} copy={copy} />)}
        </div>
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
          <p className="label mb-3 text-storm">{copy.product.teacherLabel}</p>
          <h2 className="text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.02em] text-slate">Maimoon Prince</h2>
          <p className="mb-5 mt-2 font-medium text-storm">{copy.product.teacherRoles}</p>
          <p className="mb-6 max-w-[62ch]">{story?.trim() || <span className="text-storm">{copy.card.toConfirm}</span>}</p>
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
        <div className="grid divide-y divide-mist border-y border-mist md:grid-cols-3 md:divide-x md:divide-y-0">
          {columns.map((c, i) => (
            <div key={i} className="py-6 md:px-6 md:first:pl-0">
              <h3 className="mb-2 text-xl font-semibold">{c.heading}</h3>
              <p className="mb-4 text-storm">{c.body?.trim() || copy.card.toConfirm}</p>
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

// 11 · Questions, answered: one open at a time (the <details name> group), then a WhatsApp line.
export function HomeFaq({ lang, copy, items, whatsappNumber }: { lang: string; copy: Copy; items: { question: string; answer: string }[]; whatsappNumber: string | null }) {
  const curiousHref = whatsappNumber ? `https://wa.me/${whatsappNumber}` : `/${lang}/contact`
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <h2 className={`${h2} mb-7`}>{copy.home.faqHeading}</h2>
        <div className="max-w-[860px]">
          {items.length ? (
            items.map((f, i) => (
              <details key={i} name="home-faq" open={i === 0} className="group border-b border-mist">
                <summary className="flex cursor-pointer list-none justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <ChevronDown aria-hidden className="size-6 shrink-0 text-steel transition-transform group-open:rotate-180" />
                </summary>
                <p className="mb-5 max-w-[62ch] whitespace-pre-line text-storm">{f.answer}</p>
              </details>
            ))
          ) : (
            <p className="border-b border-mist pb-5 text-storm">{copy.card.toConfirm}</p>
          )}
        </div>
        <a href={curiousHref} className="mt-7 inline-flex items-center gap-2 font-semibold" {...(whatsappNumber ? { rel: 'noopener noreferrer', target: '_blank' } : {})}>
          <MessageCircle aria-hidden className="size-[18px] shrink-0" />
          {copy.home.stillCurious}
          <ArrowRight aria-hidden className="size-[18px] shrink-0" />
        </a>
      </div>
    </section>
  )
}
