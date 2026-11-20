import { ArrowRight, CalendarDays, Clock, FileText, Languages, MapPin, PenLine, UserRound, Users } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Placeholder } from '@/components/placeholder'
import { quietButton } from '@/components/ui/button-styles'
import type { CardData } from '@/lib/catalogue/load'

const ICONS = { pages: FileText, language: Languages, style: PenLine, ages: Users, classes: CalendarDays, teacher: UserRound, mode: MapPin, batch: Clock }

const BADGE = {
  'best-seller': 'bg-slate text-paper',
  new: 'bg-crystal text-ink',
  pdf: 'border border-mist bg-paper text-ink',
}

// The card in docs/05 section 7.2 and docs/mockups/home-v2.html. The whole card is one link.
export function ListingCard({ card, toConfirm }: { card: CardData; toConfirm: string }) {
  return (
    <Link
      href={card.href}
      className="group flex flex-col rounded-card border border-mist bg-paper-2 p-4 transition-shadow duration-[240ms] hover:shadow-card"
    >
      <div className="relative mb-[26px]">
        {card.cover ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-card">
            <Image
              src={card.cover.url}
              alt={card.cover.alt}
              fill
              sizes="(min-width: 1100px) 360px, (min-width: 720px) 50vw, 100vw"
              className="object-cover transition-transform duration-[240ms] group-hover:scale-[1.03]"
            />
          </div>
        ) : (
          <Placeholder label={card.coverLabel} ratio="4:3" />
        )}
        {card.badge && (
          <span className={`label absolute -bottom-3.5 right-4 inline-flex h-7 items-center rounded-pill px-3 ${BADGE[card.badge.kind]}`}>
            {card.badge.label}
          </span>
        )}
      </div>

      <h3 className="mb-1.5 text-[clamp(1.125rem,1.6vw,1.375rem)] font-semibold leading-tight tracking-[-0.01em]">{card.title}</h3>
      <p className="mb-4 line-clamp-2 text-storm">{card.description ?? toConfirm}</p>

      <ul className="mb-4 grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
        {card.meta.map((m) => {
          const Icon = ICONS[m.icon]
          return (
            <li key={m.icon} className="flex min-w-0 items-start gap-2">
              <Icon aria-hidden className="mt-0.5 size-[18px] shrink-0 text-steel" />
              <span className="min-w-0">{m.text}</span>
            </li>
          )
        })}
      </ul>

      {card.proof.length > 0 && <p className="mb-4 text-sm font-semibold text-storm">{card.proof.join(' · ')}</p>}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-mist pt-3.5">
        <span className="text-xl font-extrabold tabular-nums">
          {card.price}
          {card.priceToConfirm && <span className="block text-[0.8125rem] font-semibold text-storm">{toConfirm}</span>}
        </span>
        <span className={quietButton}>
          {card.cta}
          <ArrowRight aria-hidden className="size-[18px] shrink-0 transition-transform duration-[240ms] group-hover:translate-x-[3px]" />
        </span>
      </div>
    </Link>
  )
}
