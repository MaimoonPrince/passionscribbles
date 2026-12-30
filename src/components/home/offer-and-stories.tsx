import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { StoryCards } from '@/components/content/story-cards'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import { isStory, type PublicTestimonial } from '@/lib/content/testimonials'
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

// Student stories (6.2 item 6): the one dark slab, pulled 32px over the section above, with the flip
// cards (D-056). Only testimonials that passed the consent check render; until there are any, no slab.
export function StoriesSlab({ copy, lang, stories }: { copy: Copy; lang: Locale; stories: PublicTestimonial[] }) {
  if (!stories.some(isStory)) return null
  return (
    <section data-section className="relative -mt-8 rounded-t-card bg-night pb-[88px] pt-16 text-cream">
      <div className={wrap}>
        <h2 className={`${h2} mb-8 !text-cream`}>{copy.home.storiesHeading}</h2>
        <StoryCards copy={copy} lang={lang} stories={stories} />
      </div>
    </section>
  )
}
