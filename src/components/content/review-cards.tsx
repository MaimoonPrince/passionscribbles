'use client'

import { Star } from 'lucide-react'
import { useState } from 'react'

export type ReviewCard = { id: number | string; quote: string; quoteLang?: string; who: string; stars: number | null; mark: string; date: string | null; link: string | null }
type Words = { outOf: string; readMore: string; readLess: string; showMore: string }

const LONG = 240 // characters; a longer quote starts clamped to six lines

// Parents' reviews as cards (D-056). Never moves by itself. On phones the first three show, then "Show more".
export function ReviewCards({ cards, words }: { cards: ReviewCard[]; words: Words }) {
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<Set<number | string>>(new Set())
  return (
    <>
      <ul className="gap-4 md:columns-2 lg:columns-3">
        {cards.map((c, i) => {
          const long = c.quote.length > LONG
          const expanded = open.has(c.id)
          return (
            <li key={c.id} className={`mb-4 break-inside-avoid rounded-card bg-surface p-5 shadow-card ${i >= 3 && !all ? 'max-md:hidden' : ''}`}>
              {c.stars != null && (
                <p className="mb-3 flex items-center gap-2">
                  <span aria-hidden className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`size-[18px] ${n <= c.stars! ? 'fill-current text-sun' : 'text-line'}`} />
                    ))}
                  </span>
                  <span className="text-[0.8125rem] font-semibold text-fg-2">{words.outOf.replace('{n}', String(c.stars))}</span>
                </p>
              )}
              <blockquote lang={c.quoteLang} className={`text-lg leading-snug ${long && !expanded ? 'line-clamp-6' : ''}`}>
                “{c.quote}”
              </blockquote>
              {long && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen((s) => new Set(expanded ? [...s].filter((id) => id !== c.id) : [...s, c.id]))}
                  className="mt-2 min-h-11 font-semibold underline underline-offset-4"
                >
                  {expanded ? words.readLess : words.readMore}
                </button>
              )}
              <p className="mt-4 font-semibold">{c.who}</p>
              <p className="text-[0.9375rem] text-fg-2">
                {c.link ? (
                  <a href={c.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                    {c.mark}
                  </a>
                ) : (
                  c.mark
                )}
                {c.date && ` · ${c.date}`}
              </p>
            </li>
          )
        })}
      </ul>
      {cards.length > 3 && !all && (
        <button type="button" onClick={() => setAll(true)} className="mt-2 min-h-12 rounded-pill border border-line bg-surface px-6 font-semibold md:hidden">
          {words.showMore}
        </button>
      )}
    </>
  )
}
