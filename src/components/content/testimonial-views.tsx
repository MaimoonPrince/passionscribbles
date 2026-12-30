import Image from 'next/image'

import { BeforeAfter } from '@/components/home/before-after'
import { Placeholder } from '@/components/placeholder'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'

// A before/after pair as a slider (docs/05 6.2 item 7, and /student-results). Only testimonials that
// passed the consent check reach it. Stories are flip cards now (story-cards.tsx).

export function PairSlider({ t, copy }: { t: PublicTestimonial; copy: Copy }) {
  if (!t.before || !t.after) return null
  return (
    <BeforeAfter
      label={copy.home.compareLabel}
      before={<Image src={t.before.url} alt={t.before.alt || copy.home.before} fill unoptimized sizes="(min-width: 1024px) 380px, 50vw" className="object-cover" />}
      after={<Image src={t.after.url} alt={t.after.alt || copy.home.after} fill unoptimized sizes="(min-width: 1024px) 380px, 50vw" className="object-cover" />}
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
