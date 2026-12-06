import { Star } from 'lucide-react'

import { ReviewCards, type ReviewCard } from '@/components/content/review-cards'
import { Placeholder } from '@/components/placeholder'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'
import type { reviewBadge } from '@/lib/home'
import type { Locale } from '@/lib/i18n'

// "What parents say" (D-056): real reviews typed into admin, each with a consent record (only those
// that passed the consent check reach here). The star badge only when the owner entered real numbers
// (reviewBadge in src/lib/home.ts); until there are reviews, three marked placeholders and no badge.
export function Reviews({ copy, lang, items, badge }: { copy: Copy; lang: Locale; items: PublicTestimonial[]; badge: ReturnType<typeof reviewBadge> }) {
  const r = copy.reviews
  const locale = `${lang}-IN`
  const date = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
  const cards: ReviewCard[] = items.flatMap((t) =>
    t.kind === 'review' && t.review && t.quote
      ? [
          {
            id: t.id,
            quote: t.quote.value,
            quoteLang: t.quote.lang === lang ? undefined : t.quote.lang,
            who: [t.firstName ?? r.aParent, t.area].filter(Boolean).join(', '),
            stars: t.review.stars,
            mark: r[t.review.source],
            date: t.review.reviewedOn ? date.format(new Date(t.review.reviewedOn)) : null,
            link: t.review.link,
          },
        ]
      : [],
  )
  const n = new Intl.NumberFormat(locale)

  return (
    <>
      {badge && cards.length > 0 && (
        <p className="mb-8 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-pill bg-surface px-5 py-3 shadow-card">
          <Star aria-hidden className="size-5 fill-current text-sun" />
          <span className="font-semibold">
            {r.badge.replace('{average}', new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(badge.average)).replace('{count}', n.format(badge.count))}
          </span>
          {badge.link && (
            <a href={badge.link} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
              {r.seeAll}
            </a>
          )}
        </p>
      )}
      {cards.length ? (
        <ReviewCards cards={cards} words={{ outOf: r.outOf, readMore: r.readMore, readLess: r.readLess, showMore: r.showMore }} />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Placeholder key={i} label={r.placeholder} ratio="4:3" />
          ))}
        </div>
      )}
    </>
  )
}
