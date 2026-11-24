import Image from 'next/image'

import { BeforeAfter } from '@/components/home/before-after'
import { Placeholder } from '@/components/placeholder'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'
import type { Locale } from '@/lib/i18n'

// The two ways a testimonial is shown (docs/05 6.2 items 6 and 7, and /student-results): a story card
// and a before/after slider. Only testimonials that passed the consent check reach these.

const other = (text: { lang: Locale }, page: Locale) => (text.lang === page ? undefined : text.lang)

// "Aadhya, Anna Nagar · Grade 4 · Cursive Club", leaving out what is empty.
export function StoryMeta({ t, lang }: { t: PublicTestimonial; lang: Locale }) {
  const who = [t.firstName, t.area].filter(Boolean).join(', ')
  return (
    <figcaption className="text-[0.9375rem] text-storm">
      {[who || null, t.course?.title ?? null].filter(Boolean).join(' · ')}
      {t.grade && (
        <>
          {(who || t.course) && ' · '}
          <span lang={other(t.grade, lang)}>{t.grade.value}</span>
        </>
      )}
    </figcaption>
  )
}

export function StoryCard({ t, lang }: { t: PublicTestimonial; lang: Locale }) {
  return (
    <figure className="flex w-[min(340px,82vw)] shrink-0 snap-start flex-col gap-4 rounded-card bg-paper-2 p-6 text-ink">
      {t.quote && (
        <blockquote lang={other(t.quote, lang)} className="text-lg font-medium">
          {t.quote.value}
        </blockquote>
      )}
      <StoryMeta t={t} lang={lang} />
    </figure>
  )
}

export function PairSlider({ t, copy }: { t: PublicTestimonial; copy: Copy }) {
  if (!t.before || !t.after) return null
  return (
    <BeforeAfter
      label={copy.home.compareLabel}
      before={<Image src={t.before.url} alt={t.before.alt || copy.home.before} fill sizes="(min-width: 1024px) 380px, 50vw" className="object-cover" />}
      after={<Image src={t.after.url} alt={t.after.alt || copy.home.after} fill sizes="(min-width: 1024px) 380px, 50vw" className="object-cover" />}
    />
  )
}

// Until real pairs with consent exist: clearly marked placeholders (docs/05 section 9).
export function PlaceholderPair({ copy }: { copy: Copy }) {
  return (
    <BeforeAfter
      label={copy.home.compareLabel}
      before={<Placeholder label={copy.home.before} ratio="4:3" className="size-full" />}
      after={<Placeholder label={copy.home.after} ratio="4:3" className="size-full items-start justify-end" />}
    />
  )
}
