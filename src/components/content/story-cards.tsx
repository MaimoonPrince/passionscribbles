import { RotateCw } from 'lucide-react'
import Image from 'next/image'

import { FlipCard, FlipRow } from '@/components/content/flip-card'
import type { Copy } from '@/content/copy'
import { isStory, type PublicTestimonial } from '@/lib/content/testimonials'
import type { Locale } from '@/lib/i18n'

// "Meet a few of our students" as flip cards (D-056): the child's work on the front, the parent's
// words on the back; never a child's photo. Only testimonials that passed the consent check reach
// here (src/lib/content/testimonials.ts).

const other = (text: { lang: Locale }, page: Locale) => (text.lang === page ? undefined : text.lang)
const face = 'flex aspect-[4/5] w-full flex-col overflow-hidden rounded-card'

export function StoryCards({ copy, lang, stories }: { copy: Copy; lang: Locale; stories: PublicTestimonial[] }) {
  const f = copy.flip
  const real = stories.filter(isStory)
  const hint = (text: string) => (
    <span className="mt-auto inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold">
      <RotateCw aria-hidden className="size-4" />
      {text}
    </span>
  )

  const cards = real.map((t) => {
    const meta = [t.grade?.value, t.course?.title].filter(Boolean).join(' · ')
    const front = (
      <span className={`${face} relative bg-surface text-fg shadow-card`}>
        <span className="relative block flex-1">
          {t.work ? (
            <Image src={t.work.url} alt={t.work.alt || f.workAlt} fill unoptimized sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 80vw" className="object-cover" />
          ) : (
            <span className="ruled block size-full bg-cream" />
          )}
        </span>
        <span className="flex flex-col gap-1 p-4">
          <span className="text-lg font-extrabold">{t.firstName ?? f.aStudent}</span>
          {meta && <span className="text-[0.9375rem] text-fg-2">{meta}</span>}
          {hint(f.readWords)}
        </span>
      </span>
    )
    const back = (
      <span className={`${face} gap-4 bg-sun p-5 text-ink`}>
        <span lang={t.quote ? other(t.quote, lang) : undefined} className="overflow-y-auto text-lg font-medium leading-snug">
          “{t.quote?.value}”
        </span>
        <span className="mt-auto text-[0.9375rem] font-semibold">{[t.firstName ? f.parentOf.replace('{name}', t.firstName) : f.aParent, t.area].filter(Boolean).join(', ')}</span>
        {hint(f.seeWork)}
      </span>
    )
    return (
      <li key={t.id} className="w-[min(300px,78vw)] shrink-0 snap-start md:w-auto">
        <FlipCard front={front} back={back} />
      </li>
    )
  })

  return (
    <FlipRow prev={f.prev} next={f.next}>
      {cards}
    </FlipRow>
  )
}
