import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { StoryCard } from '@/components/content/testimonial-views'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'
import type { Locale } from '@/lib/i18n'

import { h2, wrap } from './styles'

type Offer = { title?: string | null; line?: string | null; facts?: { value: string; label: string }[] | null; buttonLabel?: string | null; buttonLink?: string | null }

// Featured offer (docs/05 6.2 item 5): one blush band, only when the founder has given it a title.
export function FeaturedOffer({ lang, offer }: { lang: string; offer: Offer | null | undefined }) {
  if (!offer?.title?.trim()) return null
  return (
    <section data-section className="py-10">
      <div className={wrap}>
        <div className="grid gap-6 rounded-card bg-blush text-ink p-6 sm:p-10">
          <div>
            <h2 className="text-[clamp(1.5rem,3vw,2.25rem)] font-extrabold text-ink">{offer.title}</h2>
            {offer.line && <p className="mt-2 max-w-[62ch]">{offer.line}</p>}
          </div>
          {!!offer.facts?.length && (
            <dl className="grid grid-cols-1 gap-6 min-[480px]:grid-cols-3">
              {offer.facts.map((f, i) => (
                <div key={i}>
                  <dt className="label text-ink-2">{f.label}</dt>
                  <dd className="text-[clamp(2rem,5vw,3rem)] font-extrabold leading-none tabular-nums text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {offer.buttonLabel && offer.buttonLink && (
            <div>
              <Link href={`/${lang}${offer.buttonLink}`} className={primaryButton}>
                {offer.buttonLabel}
                <ArrowRight aria-hidden className="size-[18px] shrink-0" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// Student stories (6.2 item 6): the one dark slab, pulled 32px over the section above. Only
// testimonials that passed the consent check render (src/lib/content/testimonials.ts); until there
// are any, clearly marked placeholders.
export function StoriesSlab({ copy, lang, stories }: { copy: Copy; lang: Locale; stories: PublicTestimonial[] }) {
  const real = stories.filter((s) => s.quote)
  return (
    <section data-section className="relative -mt-8 rounded-t-card bg-night pb-[88px] pt-16 text-cream">
      <div className={wrap}>
        <h2 className={`${h2} mb-8 !text-cream`}>{copy.home.storiesHeading}</h2>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-color:var(--color-cream)_var(--color-night)] [scrollbar-width:thin]">
          {real.map((t) => (
            <StoryCard key={t.id} t={t} lang={lang} />
          ))}
          {!real.length && [0, 1, 2, 3].map((i) => (
            <figure key={i} className="flex w-[min(340px,82vw)] shrink-0 snap-start flex-col gap-4 rounded-card bg-surface p-6 text-fg">
              <blockquote className="text-lg font-medium">
                {copy.home.storyPlaceholder} <span className="text-[0.8125rem] font-semibold text-fg-2">{copy.card.toConfirm}</span>
              </blockquote>
              <figcaption className="text-[0.9375rem] text-fg-2">
                {copy.home.storyMetaPlaceholder} <span className="text-[0.8125rem] font-semibold">{copy.card.toConfirm}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
