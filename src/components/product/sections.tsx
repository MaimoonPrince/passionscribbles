import { ArrowRight, ChevronDown } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { META_ICONS } from '@/components/listing/meta-icons'
import { Placeholder } from '@/components/placeholder'
import { quietButton } from '@/components/ui/button-styles'
import type { MetaItem } from '@/lib/catalogue/card'

// The left column of the product page (docs/05 section 7.3), in order. Server components only.

export const sectionHeading = 'mb-4 text-[clamp(1.375rem,2.4vw,1.75rem)] font-extrabold tracking-[-0.01em] text-slate [&:lang(hi)]:tracking-normal [&:lang(ta)]:tracking-normal'

export function Facts({ items }: { items: MetaItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
      {items.map((m) => {
        const Icon = META_ICONS[m.icon]
        return (
          <li key={m.icon} className="flex min-w-0 items-start gap-2.5 rounded-chip border border-mist bg-paper-2 px-3.5 py-3">
            <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-steel" />
            <span className="min-w-0">{m.text}</span>
          </li>
        )
      })}
    </ul>
  )
}

type Img = { url: string; alt: string } | null
type GalleryProps = { label: string; images: Img[]; coverLabel: string; pageLabel: string; emptySlots?: number }
export function Gallery({ label, images, coverLabel, pageLabel, emptySlots = 3 }: GalleryProps) {
  // Cover first, then sample pages. Until photos exist: placeholders (workbooks: cover + two pages).
  const slots = images.some(Boolean) ? images.filter(Boolean) : Array<Img>(emptySlots).fill(null)
  return (
    <section aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-color:var(--color-mist)_transparent] [scrollbar-width:thin]">
      {slots.map((img, i) => (
        <div key={i} className="w-[85%] max-w-[560px] shrink-0 snap-start">
          {img ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card">
              <Image src={img.url} alt={img.alt} fill sizes="(min-width: 1024px) 560px, 85vw" className="object-cover" />
            </div>
          ) : (
            <Placeholder label={i === 0 ? coverLabel : pageLabel} ratio="4:3" />
          )}
        </div>
      ))}
    </section>
  )
}

export function NumberedList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <section>
      <h2 className={sectionHeading}>{title}</h2>
      {items.length ? (
        <ol className="grid gap-3">
          {items.map((text, i) => (
            <li key={i} className="flex gap-4 border-b border-mist pb-3">
              <span className="text-2xl font-extrabold leading-none text-steel tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 pt-0.5">{text}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-storm">{empty}</p>
      )}
    </section>
  )
}

export function TextSection({ title, text, empty }: { title: string; text: string | null | undefined; empty: string }) {
  return (
    <section>
      <h2 className={sectionHeading}>{title}</h2>
      <p className="max-w-[62ch] whitespace-pre-line">{text?.trim() || <span className="text-storm">{empty}</span>}</p>
    </section>
  )
}

export function Teacher({ lang, label, roles, readStory, portraitLabel }: { lang: string; label: string; roles: string; readStory: string; portraitLabel: string }) {
  return (
    <section className="grid grid-cols-[minmax(0,120px)_1fr] items-center gap-5 rounded-card border border-mist bg-paper-2 p-4">
      <Placeholder label={portraitLabel} ratio="4:5" />
      <div className="min-w-0">
        <p className="label mb-1 text-storm">{label}</p>
        <p className="text-xl font-extrabold text-slate">Maimoon Prince</p>
        <p className="mb-3 text-storm">{roles}</p>
        <Link href={`/${lang}/about`} className={quietButton}>
          {readStory}
          <ArrowRight aria-hidden className="size-[18px] shrink-0" />
        </Link>
      </div>
    </section>
  )
}

export function Faq({ title, items }: { title: string; items: { question: string; answer: string }[] }) {
  if (!items.length) return null
  return (
    <section>
      <h2 className={sectionHeading}>{title}</h2>
      {items.map((f, i) => (
        <details key={i} open={i === 0} className="group border-b border-mist">
          <summary className="flex cursor-pointer list-none justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            {f.question}
            <ChevronDown aria-hidden className="size-6 shrink-0 text-steel transition-transform group-open:rotate-180" />
          </summary>
          <p className="mb-5 max-w-[62ch] whitespace-pre-line text-storm">{f.answer}</p>
        </details>
      ))}
    </section>
  )
}

export function Closing({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-blush p-6">
      {/* ink, not slate: slate on blush only passes for 24px+ bold, and this shrinks to 20px on phones */}
      <p className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-extrabold text-ink">{title}</p>
      {children}
    </section>
  )
}
